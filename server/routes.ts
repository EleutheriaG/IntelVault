import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import type { RoleType } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import { canAttemptLogin, recordFailedAttempt, recordSuccessfulLogin } from "./authRateLimiter";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
        file.mimetype === "application/vnd.ms-excel") {
      cb(null, true);
    } else {
      cb(new Error("Only Excel files are allowed"));
    }
  },
});

// Login request validation schema
const loginSchema = z.object({
  username: z.string().min(1, "Username is required").max(100),
  password: z.string().min(1, "Password is required").max(255),
});

// Extend Express Request to include user claims
declare global {
  namespace Express {
    interface User {
      claims: {
        sub: string;
        email?: string;
        first_name?: string;
        last_name?: string;
      };
    }
  }
}

// Middleware to check user role
function requireRole(...allowedRoles: RoleType[]) {
  return async (req: any, res: any, next: any) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      const userRole = await storage.getUserRole(userId);
      if (!userRole || !allowedRoles.includes(userRole.role as RoleType)) {
        return res.status(403).json({ message: "Forbidden: Insufficient permissions" });
      }

      req.userRole = userRole;
      next();
    } catch (error) {
      console.error("Role check error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  };
}

// Activity logging helper
async function logActivity(
  userId: string,
  userRole: string | undefined,
  actionType: string,
  resource?: string,
  resourceId?: string,
  details?: any,
  req?: any
) {
  try {
    await storage.createActivityLog({
      userId,
      userRole,
      actionType,
      resource,
      resourceId,
      details,
      ipAddress: req?.ip || req?.connection?.remoteAddress,
      userAgent: req?.get('user-agent'),
      status: 'success',
    });
  } catch (error) {
    console.error("Failed to log activity:", error);
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup auth
  await setupAuth(app);
  registerAuthRoutes(app);

  // Custom username/password login endpoint
  app.post("/api/auth/login", async (req: any, res) => {
    try {
      // Validate request body with Zod
      const parseResult = loginSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          message: "Invalid request",
          errors: parseResult.error.errors.map(e => e.message)
        });
      }

      const { username, password } = parseResult.data;

      // Check rate limiting before attempting authentication
      const canAttempt = canAttemptLogin(username);
      if (!canAttempt.allowed) {
        const minutes = Math.ceil((canAttempt.remainingTimeSeconds || 0) / 60);
        return res.status(429).json({ 
          message: `Account temporarily locked due to too many failed attempts. Please try again in ${minutes} minute${minutes !== 1 ? 's' : ''}.`,
          locked: true,
          lockUntil: canAttempt.lockUntil,
          remainingTimeSeconds: canAttempt.remainingTimeSeconds,
        });
      }

      // Authenticate user with credentials
      const user = await storage.authenticateUser(username, password);
      
      if (!user) {
        // Record failed attempt
        const attemptResult = recordFailedAttempt(username);
        
        if (attemptResult.locked) {
          const minutes = Math.ceil((attemptResult.remainingTimeSeconds || 0) / 60);
          return res.status(429).json({ 
            message: `Too many failed login attempts. Your account has been temporarily locked for ${minutes} minutes.`,
            locked: true,
            lockUntil: attemptResult.lockUntil,
            remainingTimeSeconds: attemptResult.remainingTimeSeconds,
          });
        }
        
        // Return error with attempts remaining
        return res.status(401).json({ 
          message: `Invalid username or password. ${attemptResult.attemptsRemaining} attempt${attemptResult.attemptsRemaining !== 1 ? 's' : ''} remaining before lockout.`,
          attemptsRemaining: attemptResult.attemptsRemaining,
        });
      }
      
      // Clear failed attempts on successful login
      recordSuccessfulLogin(username);

      // Set up session with expires_at for compatibility with isAuthenticated middleware
      const sessionTtl = 7 * 24 * 60 * 60; // 1 week in seconds
      const expiresAt = Math.floor(Date.now() / 1000) + sessionTtl;
      
      const sessionUser = {
        claims: { 
          sub: user.id, 
          email: user.email, 
          first_name: user.firstName, 
          last_name: user.lastName 
        },
        expires_at: expiresAt,
      };

      req.login(sessionUser, (err: any) => {
        if (err) {
          console.error("Login error:", err);
          return res.status(500).json({ message: "Login failed" });
        }
        
        logActivity(user.id, user.role || 'unknown', 'login', 'session', undefined, { method: 'credentials' }, req);
        res.json({ success: true, user: { id: user.id, email: user.email, role: user.role } });
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Authentication failed" });
    }
  });

  // Seed validation data and demo users on startup
  await storage.seedValidationData();
  await storage.seedDemoUsers();

  // Get user role endpoint
  app.get("/api/user/role", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const userRole = await storage.getUserRole(userId);
      
      // If no role assigned, assign default role (individual_client for new users)
      if (!userRole) {
        const newRole = await storage.assignUserRole({
          userId,
          role: 'individual_client',
          assignedBy: 'system',
        });
        
        await logActivity(userId, 'individual_client', 'user_create', 'user', userId, {
          defaultRole: 'individual_client'
        }, req);
        
        return res.json({ role: newRole.role, userRole: newRole });
      }
      
      res.json({ role: userRole.role, userRole });
    } catch (error) {
      console.error("Error fetching user role:", error);
      res.status(500).json({ message: "Failed to fetch user role" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const stats = await storage.getDashboardStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Data entries CRUD
  app.get("/api/data-entries", isAuthenticated, async (req: any, res) => {
    try {
      const { page, limit, search, status } = req.query;
      const userId = req.user?.claims?.sub;
      const userRole = await storage.getUserRole(userId);
      
      // External users can only see their own data
      const isExternal = ['individual_client', 'organization'].includes(userRole?.role || '');
      
      const result = await storage.getDataEntries({
        page: parseInt(page as string) || 1,
        limit: parseInt(limit as string) || 10,
        search: search as string,
        status: status as string,
        userId: isExternal ? userId : undefined,
      });
      
      res.json({
        ...result,
        page: parseInt(page as string) || 1,
        totalPages: Math.ceil(result.total / (parseInt(limit as string) || 10)),
      });
    } catch (error) {
      console.error("Error fetching data entries:", error);
      res.status(500).json({ message: "Failed to fetch data entries" });
    }
  });

  app.post("/api/data-entries", isAuthenticated, requireRole('admin', 'data_entry', 'supervisory'), async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const userRole = await storage.getUserRole(userId);
      
      // Validate request body
      const { insertDataEntrySchema } = await import("@shared/schema");
      const parseResult = insertDataEntrySchema.safeParse(req.body);
      
      if (!parseResult.success) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: parseResult.error.flatten().fieldErrors 
        });
      }
      
      const entry = await storage.createDataEntry({
        ...parseResult.data,
        createdBy: userId,
      });
      
      await logActivity(userId, userRole?.role, 'create', 'data_entry', entry.id, {
        entryNumber: entry.entryNumber,
      }, req);
      
      res.status(201).json(entry);
    } catch (error) {
      console.error("Error creating data entry:", error);
      res.status(500).json({ message: "Failed to create data entry" });
    }
  });

  app.put("/api/data-entries/:id", isAuthenticated, requireRole('admin', 'data_entry', 'supervisory'), async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const userRole = await storage.getUserRole(userId);
      const { id } = req.params;
      
      // Validate request body (partial validation for updates)
      const { insertDataEntrySchema } = await import("@shared/schema");
      const parseResult = insertDataEntrySchema.partial().safeParse(req.body);
      
      if (!parseResult.success) {
        return res.status(400).json({ 
          message: "Validation error", 
          errors: parseResult.error.flatten().fieldErrors 
        });
      }
      
      const entry = await storage.updateDataEntry(id, {
        ...parseResult.data,
        updatedBy: userId,
      });
      
      if (!entry) {
        return res.status(404).json({ message: "Entry not found" });
      }
      
      await logActivity(userId, userRole?.role, 'update', 'data_entry', id, parseResult.data, req);
      
      res.json(entry);
    } catch (error) {
      console.error("Error updating data entry:", error);
      res.status(500).json({ message: "Failed to update data entry" });
    }
  });

  app.post("/api/data-entries/:id/approve", isAuthenticated, requireRole('admin', 'supervisory'), async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const userRole = await storage.getUserRole(userId);
      const { id } = req.params;
      
      const entry = await storage.approveDataEntry(id, userId);
      
      if (!entry) {
        return res.status(404).json({ message: "Entry not found" });
      }
      
      await logActivity(userId, userRole?.role, 'approve', 'data_entry', id, {
        entryNumber: entry.entryNumber,
      }, req);
      
      res.json(entry);
    } catch (error) {
      console.error("Error approving data entry:", error);
      res.status(500).json({ message: "Failed to approve data entry" });
    }
  });

  // Activity logs
  app.get("/api/activity-logs", isAuthenticated, requireRole('admin', 'supervisory', 'analyst', 'junior_it'), async (req: any, res) => {
    try {
      const { page, limit, actionType, role } = req.query;
      
      const result = await storage.getActivityLogs({
        page: parseInt(page as string) || 1,
        limit: parseInt(limit as string) || 15,
        actionType: actionType as string,
        role: role as string,
      });
      
      res.json({
        ...result,
        page: parseInt(page as string) || 1,
        totalPages: Math.ceil(result.total / (parseInt(limit as string) || 15)),
      });
    } catch (error) {
      console.error("Error fetching activity logs:", error);
      res.status(500).json({ message: "Failed to fetch activity logs" });
    }
  });

  // Validation data endpoints
  app.get("/api/validation/countries", isAuthenticated, async (req, res) => {
    try {
      const data = await storage.getCountries();
      res.json(data);
    } catch (error) {
      console.error("Error fetching countries:", error);
      res.status(500).json({ message: "Failed to fetch countries" });
    }
  });

  app.get("/api/validation/states/:countryCode", isAuthenticated, async (req, res) => {
    try {
      const { countryCode } = req.params;
      const data = await storage.getStates(countryCode);
      res.json(data);
    } catch (error) {
      console.error("Error fetching states:", error);
      res.status(500).json({ message: "Failed to fetch states" });
    }
  });

  app.get("/api/validation/cities/:stateCode", isAuthenticated, async (req, res) => {
    try {
      const { stateCode } = req.params;
      const data = await storage.getCities(stateCode);
      res.json(data);
    } catch (error) {
      console.error("Error fetching cities:", error);
      res.status(500).json({ message: "Failed to fetch cities" });
    }
  });

  app.get("/api/validation/categories", isAuthenticated, async (req, res) => {
    try {
      const data = await storage.getCategories();
      res.json(data);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  // Analytics
  app.get("/api/analytics", isAuthenticated, requireRole('admin', 'analyst', 'supervisory'), async (req: any, res) => {
    try {
      const data = await storage.getAnalyticsData();
      res.json(data);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // Admin endpoints
  app.get("/api/admin/users", isAuthenticated, requireRole('admin'), async (req: any, res) => {
    try {
      const { page, limit, search, role } = req.query;
      
      const result = await storage.getAllUsers({
        page: parseInt(page as string) || 1,
        limit: parseInt(limit as string) || 10,
        search: search as string,
        role: role as string,
      });
      
      res.json({
        ...result,
        page: parseInt(page as string) || 1,
        totalPages: Math.ceil(result.total / (parseInt(limit as string) || 10)),
      });
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.put("/api/admin/users/:userId/role", isAuthenticated, requireRole('admin'), async (req: any, res) => {
    try {
      const adminId = req.user?.claims?.sub;
      const { userId } = req.params;
      const { role } = req.body;
      
      // Validate role
      const { roleEnum } = await import("@shared/schema");
      if (!roleEnum.includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }
      
      const userRole = await storage.updateUserRole(userId, role, adminId);
      
      if (!userRole) {
        return res.status(404).json({ message: "User not found" });
      }
      
      await logActivity(adminId, 'admin', 'role_change', 'user', userId, {
        newRole: role,
      }, req);
      
      res.json(userRole);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  // Incident Report endpoints
  app.get("/api/incidents", isAuthenticated, async (req: any, res) => {
    try {
      const { page, limit, search, crime, province, institution, dateFrom, dateTo } = req.query;
      
      const result = await storage.getIncidentReports({
        page: parseInt(page as string) || 1,
        limit: parseInt(limit as string) || 20,
        search: search as string,
        crime: crime as string,
        province: province as string,
        institution: institution as string,
        dateFrom: dateFrom ? new Date(dateFrom as string) : undefined,
        dateTo: dateTo ? new Date(dateTo as string) : undefined,
      });
      
      res.json({
        incidents: result.reports,
        total: result.total,
        page: parseInt(page as string) || 1,
        totalPages: Math.ceil(result.total / (parseInt(limit as string) || 20)),
      });
    } catch (error) {
      console.error("Error fetching incidents:", error);
      res.status(500).json({ message: "Failed to fetch incidents" });
    }
  });

  app.get("/api/incidents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const report = await storage.getIncidentReport(id);
      
      if (!report) {
        return res.status(404).json({ message: "Incident not found" });
      }
      
      res.json(report);
    } catch (error) {
      console.error("Error fetching incident:", error);
      res.status(500).json({ message: "Failed to fetch incident" });
    }
  });

  app.post("/api/incidents", isAuthenticated, requireRole('admin', 'data_entry', 'supervisory'), async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const userRole = req.userRole?.role;
      
      const { insertIncidentReportSchema } = await import("@shared/schema");
      const parseResult = insertIncidentReportSchema.safeParse(req.body);
      
      if (!parseResult.success) {
        return res.status(400).json({ 
          message: "Invalid data",
          errors: parseResult.error.errors 
        });
      }
      
      const report = await storage.createIncidentReport({
        ...parseResult.data,
        createdBy: userId,
      });
      
      await logActivity(userId, userRole, 'create', 'incident', report.id, {
        victimName: report.victimName,
        crime: report.crime,
      }, req);
      
      res.status(201).json(report);
    } catch (error) {
      console.error("Error creating incident:", error);
      res.status(500).json({ message: "Failed to create incident" });
    }
  });

  // Incidents file upload
  app.post("/api/incidents/upload", isAuthenticated, requireRole('admin', 'data_entry', 'supervisory'), upload.single('file'), async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const userRole = req.userRole?.role;
      
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      
      const { importIncidentsFromExcel } = await import("./import-incidents");
      const result = await importIncidentsFromExcel(req.file.path);
      
      // Clean up uploaded file
      fs.unlinkSync(req.file.path);
      
      await logActivity(userId, userRole, 'upload', 'incidents', undefined, {
        inserted: result.inserted,
        skipped: result.skipped,
        filename: req.file.originalname,
      }, req);
      
      res.json(result);
    } catch (error: any) {
      console.error("Error uploading incidents:", error);
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({ message: "Failed to process upload", error: error.message });
    }
  });

  // Incident analytics
  app.get("/api/incidents/analytics/summary", isAuthenticated, requireRole('admin', 'analyst', 'supervisory', 'individual_client', 'organization'), async (req: any, res) => {
    try {
      const { crime, province, institution, dateFrom, dateTo } = req.query;
      
      console.log("Analytics request filters:", { crime, province, institution, dateFrom, dateTo });
      
      const data = await storage.getIncidentAnalytics({
        crime: crime as string,
        province: province as string,
        institution: institution as string,
        dateFrom: dateFrom ? new Date(dateFrom as string) : undefined,
        dateTo: dateTo ? new Date(dateTo as string) : undefined,
      });
      
      console.log("Analytics response - total:", data.totalIncidents);
      
      res.json(data);
    } catch (error) {
      console.error("Error fetching incident analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // Lookup endpoints for dropdowns
  app.get("/api/lookups/crimes", isAuthenticated, async (req, res) => {
    try {
      const data = await storage.getCrimeTypes();
      res.json(data);
    } catch (error) {
      console.error("Error fetching crime types:", error);
      res.status(500).json({ message: "Failed to fetch crime types" });
    }
  });

  // Alias for crime-types
  app.get("/api/lookups/crime-types", isAuthenticated, async (req, res) => {
    try {
      const data = await storage.getCrimeTypes();
      res.json(data);
    } catch (error) {
      console.error("Error fetching crime types:", error);
      res.status(500).json({ message: "Failed to fetch crime types" });
    }
  });

  app.get("/api/lookups/provinces", isAuthenticated, async (req, res) => {
    try {
      const data = await storage.getProvinces();
      res.json(data);
    } catch (error) {
      console.error("Error fetching provinces:", error);
      res.status(500).json({ message: "Failed to fetch provinces" });
    }
  });

  app.get("/api/lookups/districts", isAuthenticated, async (req, res) => {
    try {
      const { provinceId } = req.query;
      const data = await storage.getDistricts(provinceId as string);
      res.json(data);
    } catch (error) {
      console.error("Error fetching districts:", error);
      res.status(500).json({ message: "Failed to fetch districts" });
    }
  });

  app.get("/api/lookups/institutions", isAuthenticated, async (req, res) => {
    try {
      const data = await storage.getInstitutions();
      res.json(data);
    } catch (error) {
      console.error("Error fetching institutions:", error);
      res.status(500).json({ message: "Failed to fetch institutions" });
    }
  });

  // Import endpoint (admin only)
  app.post("/api/admin/import-incidents", isAuthenticated, requireRole('admin'), async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const { importIncidentsFromExcel } = await import("./import-incidents");
      const filePath = 'attached_assets/Example_Data_1768827928018.xlsx';
      
      const result = await importIncidentsFromExcel(filePath);
      
      await logActivity(userId, 'admin', 'import', 'incidents', undefined, {
        inserted: result.inserted,
        skipped: result.skipped,
      }, req);
      
      res.json(result);
    } catch (error: any) {
      console.error("Error importing incidents:", error);
      res.status(500).json({ message: "Failed to import incidents", error: error.message });
    }
  });

  // ============ DOCUMENT MANAGEMENT ENDPOINTS ============

  // Configure multer for document uploads
  const documentUpload = multer({
    dest: uploadDir,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
    fileFilter: (req, file, cb) => {
      if (file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
          file.originalname.endsWith('.docx')) {
        cb(null, true);
      } else {
        cb(new Error("Only DOCX files are allowed"));
      }
    },
  });

  // Get all documents
  app.get("/api/documents", isAuthenticated, async (req: any, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;
      
      const { getAllDocuments } = await import("./document-processor");
      const result = await getAllDocuments(limit, offset);
      
      res.json(result);
    } catch (error: any) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ message: "Failed to fetch documents", error: error.message });
    }
  });

  // Search documents with full-text search
  app.get("/api/documents/search", isAuthenticated, async (req: any, res) => {
    try {
      const query = req.query.q as string;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = parseInt(req.query.offset as string) || 0;
      
      if (!query || query.trim().length < 2) {
        return res.status(400).json({ message: "Search query must be at least 2 characters" });
      }
      
      const { searchDocuments } = await import("./document-processor");
      const result = await searchDocuments(query, limit, offset);
      
      await logActivity(
        req.user?.claims?.sub, 
        req.userRole?.role, 
        'search', 
        'documents', 
        undefined, 
        { query, resultsCount: result.total },
        req
      );
      
      res.json(result);
    } catch (error: any) {
      console.error("Error searching documents:", error);
      res.status(500).json({ message: "Failed to search documents", error: error.message });
    }
  });

  // Get single document by ID
  app.get("/api/documents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { getDocumentById } = await import("./document-processor");
      const document = await getDocumentById(req.params.id);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }
      
      res.json(document);
    } catch (error: any) {
      console.error("Error fetching document:", error);
      res.status(500).json({ message: "Failed to fetch document", error: error.message });
    }
  });

  // Upload and process single document
  app.post("/api/documents/upload", isAuthenticated, requireRole('admin', 'data_entry', 'supervisory'), 
    documentUpload.single('document'), async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      
      const { processAndStoreDocument } = await import("./document-processor");
      const result = await processAndStoreDocument(
        req.file.path,
        req.file.originalname,
        userId
      );
      
      // Clean up temp file
      fs.unlinkSync(req.file.path);
      
      await logActivity(userId, req.userRole?.role, 'upload', 'document', result.documentId, {
        fileName: result.fileName,
        success: result.success,
      }, req);
      
      res.json(result);
    } catch (error: any) {
      console.error("Error uploading document:", error);
      res.status(500).json({ message: "Failed to upload document", error: error.message });
    }
  });

  // Bulk upload multiple documents
  app.post("/api/documents/bulk-upload", isAuthenticated, requireRole('admin', 'data_entry', 'supervisory'),
    documentUpload.array('documents', 50), async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const files = req.files as Express.Multer.File[];
      
      if (!files || files.length === 0) {
        return res.status(400).json({ message: "No files uploaded" });
      }
      
      const { processAndStoreDocument } = await import("./document-processor");
      const results = [];
      
      for (const file of files) {
        const result = await processAndStoreDocument(
          file.path,
          file.originalname,
          userId
        );
        results.push(result);
        
        // Clean up temp file
        fs.unlinkSync(file.path);
      }
      
      const successCount = results.filter(r => r.success).length;
      
      await logActivity(userId, req.userRole?.role, 'bulk_upload', 'documents', undefined, {
        totalFiles: files.length,
        successCount,
        failedCount: files.length - successCount,
      }, req);
      
      res.json({
        message: `Processed ${successCount} of ${files.length} documents`,
        results,
      });
    } catch (error: any) {
      console.error("Error bulk uploading documents:", error);
      res.status(500).json({ message: "Failed to bulk upload documents", error: error.message });
    }
  });

  // Ingest documents from server directory (admin only)
  app.post("/api/admin/ingest-documents", isAuthenticated, requireRole('admin'), async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const directory = req.body.directory || 'attached_assets/document_files';
      
      const { bulkIngestDocuments } = await import("./document-processor");
      const results = await bulkIngestDocuments(directory, userId);
      
      const successCount = results.filter(r => r.success).length;
      
      await logActivity(userId, 'admin', 'ingest', 'documents', undefined, {
        directory,
        totalFiles: results.length,
        successCount,
      }, req);
      
      res.json({
        message: `Ingested ${successCount} of ${results.length} documents`,
        results,
      });
    } catch (error: any) {
      console.error("Error ingesting documents:", error);
      res.status(500).json({ message: "Failed to ingest documents", error: error.message });
    }
  });

  return httpServer;
}
