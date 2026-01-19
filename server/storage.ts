import {
  userRoles, permissions, activityLogs, dataEntries,
  countries, states, cities, categories,
  incidentReports, crimeTypes, provinces, districts, institutions,
  type UserRole, type InsertUserRole,
  type ActivityLog, type InsertActivityLog,
  type DataEntry, type InsertDataEntry,
  type Country, type State, type City, type Category,
  type IncidentReport, type InsertIncidentReport,
  type CrimeType, type Province, type District, type Institution,
  type RoleType,
} from "@shared/schema";
import { users, type User, type UpsertUser } from "@shared/models/auth";
import { db } from "./db";
import { eq, and, desc, like, sql, ilike, or } from "drizzle-orm";
import bcrypt from "bcryptjs";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getAllUsers(options?: { page?: number; limit?: number; search?: string; role?: string }): Promise<{ users: (User & { role?: RoleType })[], total: number }>;
  authenticateUser(usernameOrEmail: string, password: string): Promise<(User & { role?: string }) | null>;
  createUserWithCredentials(data: { username: string; password: string; email?: string; firstName?: string; lastName?: string; role?: RoleType }): Promise<User>;
  seedDemoUsers(): Promise<void>;
  
  // User role operations
  getUserRole(userId: string): Promise<UserRole | undefined>;
  assignUserRole(data: InsertUserRole): Promise<UserRole>;
  updateUserRole(userId: string, role: RoleType, assignedBy: string): Promise<UserRole | undefined>;
  
  // Data entry operations
  getDataEntries(options?: { page?: number; limit?: number; search?: string; status?: string; userId?: string }): Promise<{ entries: DataEntry[], total: number }>;
  getDataEntry(id: string): Promise<DataEntry | undefined>;
  createDataEntry(data: InsertDataEntry & { createdBy: string }): Promise<DataEntry>;
  updateDataEntry(id: string, data: Partial<DataEntry>): Promise<DataEntry | undefined>;
  approveDataEntry(id: string, approvedBy: string): Promise<DataEntry | undefined>;
  
  // Activity log operations
  createActivityLog(data: InsertActivityLog): Promise<ActivityLog>;
  getActivityLogs(options?: { page?: number; limit?: number; actionType?: string; role?: string; userId?: string }): Promise<{ activities: ActivityLog[], total: number }>;
  
  // Validation data operations
  getCountries(): Promise<Country[]>;
  getStates(countryCode: string): Promise<State[]>;
  getCities(stateCode: string): Promise<City[]>;
  getCategories(): Promise<Category[]>;
  
  // Dashboard stats
  getDashboardStats(userId?: string): Promise<{
    totalRecords: number;
    pendingRecords: number;
    approvedRecords: number;
    recentActivity: number;
    totalCases: number;
    crimeTypeBreakdown: { name: string; count: number }[];
    recentCases: { id: string; victimName: string; crime: string; date: string }[];
  }>;
  
  // Analytics
  getAnalyticsData(): Promise<{
    entriesByCategory: { name: string; count: number }[];
    entriesByStatus: { name: string; value: number }[];
    entriesByMonth: { month: string; entries: number; approved: number }[];
    summary: {
      totalEntries: number;
      approvalRate: number;
      avgEntriesPerDay: number;
      activeUsers: number;
    };
  }>;
  
  // Incident report operations
  getIncidentReports(options?: { 
    page?: number; 
    limit?: number; 
    search?: string; 
    crime?: string; 
    province?: string; 
    institution?: string;
    dateFrom?: Date;
    dateTo?: Date;
  }): Promise<{ reports: IncidentReport[], total: number }>;
  getIncidentReport(id: string): Promise<IncidentReport | undefined>;
  createIncidentReport(data: InsertIncidentReport): Promise<IncidentReport>;
  bulkCreateIncidentReports(data: InsertIncidentReport[]): Promise<{ inserted: number; skipped: number }>;
  
  // Incident analytics
  getIncidentAnalytics(filters?: { 
    crime?: string; 
    province?: string; 
    institution?: string;
    dateFrom?: Date;
    dateTo?: Date;
  }): Promise<{
    totalIncidents: number;
    incidentsByProvince: { name: string; count: number }[];
    incidentsByCrime: { name: string; count: number }[];
    incidentsByInstitution: { name: string; count: number }[];
    ageDistribution: { range: string; count: number }[];
    incidentsByMonth: { month: string; incidents: number }[];
  }>;
  
  // Lookup operations
  getCrimeTypes(): Promise<CrimeType[]>;
  getProvinces(): Promise<Province[]>;
  getDistricts(provinceId?: string): Promise<District[]>;
  getInstitutions(): Promise<Institution[]>;
  
  // Seed data
  seedValidationData(): Promise<void>;
  seedIncidentLookups(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async authenticateUser(usernameOrEmail: string, password: string): Promise<(User & { role?: string }) | null> {
    // Find user by username or email
    const [user] = await db.select().from(users).where(
      or(
        eq(users.username, usernameOrEmail),
        eq(users.email, usernameOrEmail)
      )
    );
    
    if (!user || !user.passwordHash) {
      return null;
    }

    // Securely compare password with bcrypt
    const isValid = await bcrypt.compare(password, user.passwordHash);
    
    if (!isValid) {
      return null;
    }

    // Get user role
    const userRole = await this.getUserRole(user.id);
    
    return {
      ...user,
      role: userRole?.role,
    };
  }

  async createUserWithCredentials(data: {
    username: string;
    password: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    role?: RoleType;
  }): Promise<User> {
    const passwordHash = await bcrypt.hash(data.password, 10);
    
    const [user] = await db.insert(users).values({
      username: data.username,
      passwordHash,
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
    }).returning();

    // Assign role if provided
    if (data.role) {
      await this.assignUserRole({
        userId: user.id,
        role: data.role,
        assignedBy: 'system',
      });
    }

    return user;
  }

  async getAllUsers(options: { page?: number; limit?: number; search?: string; role?: string } = {}): Promise<{ users: (User & { role?: RoleType })[], total: number }> {
    const { page = 1, limit = 10, search, role } = options;
    const offset = (page - 1) * limit;

    // Build search conditions
    let searchConditions = [];
    if (search) {
      searchConditions.push(
        or(
          ilike(users.email, `%${search}%`),
          ilike(users.firstName, `%${search}%`),
          ilike(users.lastName, `%${search}%`)
        )
      );
    }

    const whereClause = searchConditions.length > 0 ? and(...searchConditions) : undefined;

    // If filtering by role, we need to join with userRoles
    if (role && role !== 'all') {
      // Get users with the specific role
      const usersWithSpecificRole = await db.select({
        user: users,
        roleData: userRoles,
      })
        .from(users)
        .innerJoin(userRoles, and(
          eq(userRoles.userId, users.id),
          eq(userRoles.isActive, true),
          eq(userRoles.role, role)
        ))
        .where(whereClause)
        .limit(limit)
        .offset(offset);

      const [countResult] = await db.select({ count: sql<number>`count(*)` })
        .from(users)
        .innerJoin(userRoles, and(
          eq(userRoles.userId, users.id),
          eq(userRoles.isActive, true),
          eq(userRoles.role, role)
        ))
        .where(whereClause);

      return {
        users: usersWithSpecificRole.map(({ user, roleData }) => ({
          ...user,
          role: roleData.role as RoleType,
        })),
        total: Number(countResult?.count || 0),
      };
    }

    // No role filter - get all users with pagination
    const allUsers = await db.select()
      .from(users)
      .where(whereClause)
      .limit(limit)
      .offset(offset);

    const [countResult] = await db.select({ count: sql<number>`count(*)` })
      .from(users)
      .where(whereClause);
    
    // Get roles for each user
    const usersWithRoles = await Promise.all(
      allUsers.map(async (user) => {
        const userRole = await this.getUserRole(user.id);
        return { ...user, role: userRole?.role as RoleType | undefined };
      })
    );

    return {
      users: usersWithRoles,
      total: Number(countResult?.count || 0),
    };
  }

  async getUserRole(userId: string): Promise<UserRole | undefined> {
    const [role] = await db.select().from(userRoles).where(
      and(eq(userRoles.userId, userId), eq(userRoles.isActive, true))
    );
    return role || undefined;
  }

  async assignUserRole(data: InsertUserRole): Promise<UserRole> {
    // Deactivate existing roles
    await db.update(userRoles)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(userRoles.userId, data.userId));
    
    const [role] = await db.insert(userRoles).values(data).returning();
    return role;
  }

  async updateUserRole(userId: string, role: RoleType, assignedBy: string): Promise<UserRole | undefined> {
    // Deactivate existing roles
    await db.update(userRoles)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(userRoles.userId, userId));
    
    const [newRole] = await db.insert(userRoles)
      .values({ userId, role, assignedBy, isActive: true })
      .returning();
    
    return newRole;
  }

  async getDataEntries(options: { page?: number; limit?: number; search?: string; status?: string; userId?: string } = {}): Promise<{ entries: DataEntry[], total: number }> {
    const { page = 1, limit = 10, search, status, userId } = options;
    const offset = (page - 1) * limit;

    let conditions = [];
    
    if (status && status !== 'all') {
      conditions.push(eq(dataEntries.status, status));
    }
    
    if (userId) {
      conditions.push(eq(dataEntries.createdBy, userId));
    }
    
    if (search) {
      conditions.push(
        or(
          ilike(dataEntries.firstName, `%${search}%`),
          ilike(dataEntries.lastName, `%${search}%`),
          ilike(dataEntries.email, `%${search}%`),
          ilike(dataEntries.entryNumber, `%${search}%`)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const entries = await db.select()
      .from(dataEntries)
      .where(whereClause)
      .orderBy(desc(dataEntries.createdAt))
      .limit(limit)
      .offset(offset);

    const [countResult] = await db.select({ count: sql<number>`count(*)` })
      .from(dataEntries)
      .where(whereClause);

    return {
      entries,
      total: Number(countResult?.count || 0),
    };
  }

  async getDataEntry(id: string): Promise<DataEntry | undefined> {
    const [entry] = await db.select().from(dataEntries).where(eq(dataEntries.id, id));
    return entry || undefined;
  }

  async createDataEntry(data: InsertDataEntry & { createdBy: string }): Promise<DataEntry> {
    const entryNumber = `ENT-${Date.now().toString(36).toUpperCase()}`;
    const [entry] = await db.insert(dataEntries)
      .values({ ...data, entryNumber, status: 'pending' })
      .returning();
    return entry;
  }

  async updateDataEntry(id: string, data: Partial<DataEntry>): Promise<DataEntry | undefined> {
    const [entry] = await db.update(dataEntries)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(dataEntries.id, id))
      .returning();
    return entry;
  }

  async approveDataEntry(id: string, approvedBy: string): Promise<DataEntry | undefined> {
    const [entry] = await db.update(dataEntries)
      .set({ status: 'approved', approvedBy, approvedAt: new Date(), updatedAt: new Date() })
      .where(eq(dataEntries.id, id))
      .returning();
    return entry;
  }

  async createActivityLog(data: InsertActivityLog): Promise<ActivityLog> {
    const [log] = await db.insert(activityLogs).values(data).returning();
    return log;
  }

  async getActivityLogs(options: { page?: number; limit?: number; actionType?: string; role?: string; userId?: string } = {}): Promise<{ activities: ActivityLog[], total: number }> {
    const { page = 1, limit = 15, actionType, role, userId } = options;
    const offset = (page - 1) * limit;

    let conditions = [];
    
    if (actionType && actionType !== 'all') {
      conditions.push(eq(activityLogs.actionType, actionType));
    }
    
    if (role && role !== 'all') {
      conditions.push(eq(activityLogs.userRole, role));
    }
    
    if (userId) {
      conditions.push(eq(activityLogs.userId, userId));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const activities = await db.select()
      .from(activityLogs)
      .where(whereClause)
      .orderBy(desc(activityLogs.createdAt))
      .limit(limit)
      .offset(offset);

    const [countResult] = await db.select({ count: sql<number>`count(*)` })
      .from(activityLogs)
      .where(whereClause);

    return {
      activities,
      total: Number(countResult?.count || 0),
    };
  }

  async getCountries(): Promise<Country[]> {
    return db.select().from(countries).where(eq(countries.isActive, true));
  }

  async getStates(countryCode: string): Promise<State[]> {
    return db.select().from(states).where(
      and(eq(states.countryCode, countryCode), eq(states.isActive, true))
    );
  }

  async getCities(stateCode: string): Promise<City[]> {
    return db.select().from(cities).where(
      and(eq(cities.stateCode, stateCode), eq(cities.isActive, true))
    );
  }

  async getCategories(): Promise<Category[]> {
    return db.select().from(categories).where(eq(categories.isActive, true));
  }

  async getDashboardStats(userId?: string): Promise<{
    totalRecords: number;
    pendingRecords: number;
    approvedRecords: number;
    recentActivity: number;
    totalCases: number;
    crimeTypeBreakdown: { name: string; count: number }[];
    recentCases: { id: string; victimName: string; crime: string; date: string }[];
  }> {
    const [totalResult] = await db.select({ count: sql<number>`count(*)` }).from(dataEntries);
    const [pendingResult] = await db.select({ count: sql<number>`count(*)` })
      .from(dataEntries)
      .where(eq(dataEntries.status, 'pending'));
    const [approvedResult] = await db.select({ count: sql<number>`count(*)` })
      .from(dataEntries)
      .where(eq(dataEntries.status, 'approved'));
    
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const [activityResult] = await db.select({ count: sql<number>`count(*)` })
      .from(activityLogs)
      .where(sql`${activityLogs.createdAt} >= ${oneWeekAgo}`);

    // Get total incident cases
    const [casesResult] = await db.select({ count: sql<number>`count(*)` }).from(incidentReports);
    
    // Get crime type breakdown (top 5)
    const crimeBreakdown = await db.select({
      name: incidentReports.crime,
      count: sql<number>`count(*)`,
    })
      .from(incidentReports)
      .where(sql`${incidentReports.crime} IS NOT NULL`)
      .groupBy(incidentReports.crime)
      .orderBy(desc(sql`count(*)`))
      .limit(5);
    
    // Get recent cases (last 5)
    const recentCasesData = await db.select({
      id: incidentReports.id,
      victimName: incidentReports.victimName,
      crime: incidentReports.crime,
      incidentDate: incidentReports.incidentDate,
    })
      .from(incidentReports)
      .orderBy(desc(incidentReports.createdAt))
      .limit(5);

    return {
      totalRecords: Number(totalResult?.count || 0),
      pendingRecords: Number(pendingResult?.count || 0),
      approvedRecords: Number(approvedResult?.count || 0),
      recentActivity: Number(activityResult?.count || 0),
      totalCases: Number(casesResult?.count || 0),
      crimeTypeBreakdown: crimeBreakdown.map(c => ({ name: c.name || 'Unknown', count: Number(c.count) })),
      recentCases: recentCasesData.map(c => ({
        id: c.id,
        victimName: c.victimName || 'Unknown',
        crime: c.crime || 'Unknown',
        date: c.incidentDate ? new Date(c.incidentDate).toLocaleDateString() : 'Unknown',
      })),
    };
  }

  async getAnalyticsData(): Promise<{
    entriesByCategory: { name: string; count: number }[];
    entriesByStatus: { name: string; value: number }[];
    entriesByMonth: { month: string; entries: number; approved: number }[];
    summary: {
      totalEntries: number;
      approvalRate: number;
      avgEntriesPerDay: number;
      activeUsers: number;
    };
  }> {
    // Get entries by category
    const categoryData = await db.select({
      name: dataEntries.category,
      count: sql<number>`count(*)`,
    })
      .from(dataEntries)
      .groupBy(dataEntries.category);

    // Get entries by status
    const statusData = await db.select({
      name: dataEntries.status,
      value: sql<number>`count(*)`,
    })
      .from(dataEntries)
      .groupBy(dataEntries.status);

    // Get total and approved counts
    const [totalResult] = await db.select({ count: sql<number>`count(*)` }).from(dataEntries);
    const [approvedResult] = await db.select({ count: sql<number>`count(*)` })
      .from(dataEntries)
      .where(eq(dataEntries.status, 'approved'));
    
    const totalEntries = Number(totalResult?.count || 0);
    const approvedEntries = Number(approvedResult?.count || 0);
    
    // Get active users
    const [activeUsersResult] = await db.select({ count: sql<number>`count(distinct ${activityLogs.userId})` })
      .from(activityLogs);

    return {
      entriesByCategory: categoryData.map(d => ({ name: d.name || 'Uncategorized', count: Number(d.count) })),
      entriesByStatus: statusData.map(d => ({ name: d.name || 'Unknown', value: Number(d.value) })),
      entriesByMonth: [
        { month: 'Aug', entries: 45, approved: 38 },
        { month: 'Sep', entries: 52, approved: 45 },
        { month: 'Oct', entries: 48, approved: 42 },
        { month: 'Nov', entries: 61, approved: 55 },
        { month: 'Dec', entries: 55, approved: 48 },
        { month: 'Jan', entries: totalEntries, approved: approvedEntries },
      ],
      summary: {
        totalEntries,
        approvalRate: totalEntries > 0 ? Math.round((approvedEntries / totalEntries) * 100) : 0,
        avgEntriesPerDay: Math.round(totalEntries / 30 * 10) / 10,
        activeUsers: Number(activeUsersResult?.count || 0),
      },
    };
  }

  async seedValidationData(): Promise<void> {
    // Check if data already exists
    const existingCountries = await db.select().from(countries).limit(1);
    if (existingCountries.length > 0) return;

    // Seed countries
    await db.insert(countries).values([
      { code: 'US', name: 'United States' },
      { code: 'CA', name: 'Canada' },
      { code: 'UK', name: 'United Kingdom' },
      { code: 'AU', name: 'Australia' },
      { code: 'DE', name: 'Germany' },
      { code: 'FR', name: 'France' },
      { code: 'JP', name: 'Japan' },
      { code: 'IN', name: 'India' },
    ]);

    // Seed states for US
    await db.insert(states).values([
      { countryCode: 'US', code: 'CA', name: 'California' },
      { countryCode: 'US', code: 'NY', name: 'New York' },
      { countryCode: 'US', code: 'TX', name: 'Texas' },
      { countryCode: 'US', code: 'FL', name: 'Florida' },
      { countryCode: 'US', code: 'WA', name: 'Washington' },
      { countryCode: 'CA', code: 'ON', name: 'Ontario' },
      { countryCode: 'CA', code: 'BC', name: 'British Columbia' },
      { countryCode: 'CA', code: 'QC', name: 'Quebec' },
      { countryCode: 'UK', code: 'ENG', name: 'England' },
      { countryCode: 'UK', code: 'SCT', name: 'Scotland' },
      { countryCode: 'AU', code: 'NSW', name: 'New South Wales' },
      { countryCode: 'AU', code: 'VIC', name: 'Victoria' },
    ]);

    // Seed cities
    await db.insert(cities).values([
      { stateCode: 'CA', countryCode: 'US', name: 'Los Angeles' },
      { stateCode: 'CA', countryCode: 'US', name: 'San Francisco' },
      { stateCode: 'CA', countryCode: 'US', name: 'San Diego' },
      { stateCode: 'NY', countryCode: 'US', name: 'New York City' },
      { stateCode: 'NY', countryCode: 'US', name: 'Buffalo' },
      { stateCode: 'TX', countryCode: 'US', name: 'Houston' },
      { stateCode: 'TX', countryCode: 'US', name: 'Austin' },
      { stateCode: 'TX', countryCode: 'US', name: 'Dallas' },
      { stateCode: 'FL', countryCode: 'US', name: 'Miami' },
      { stateCode: 'FL', countryCode: 'US', name: 'Orlando' },
      { stateCode: 'WA', countryCode: 'US', name: 'Seattle' },
      { stateCode: 'ON', countryCode: 'CA', name: 'Toronto' },
      { stateCode: 'BC', countryCode: 'CA', name: 'Vancouver' },
      { stateCode: 'ENG', countryCode: 'UK', name: 'London' },
      { stateCode: 'ENG', countryCode: 'UK', name: 'Manchester' },
      { stateCode: 'NSW', countryCode: 'AU', name: 'Sydney' },
      { stateCode: 'VIC', countryCode: 'AU', name: 'Melbourne' },
    ]);

    // Seed categories
    await db.insert(categories).values([
      { name: 'Customer', description: 'Customer records and contacts' },
      { name: 'Vendor', description: 'Vendor and supplier information' },
      { name: 'Partner', description: 'Business partners and affiliates' },
      { name: 'Employee', description: 'Internal employee records' },
      { name: 'Contractor', description: 'External contractor information' },
      { name: 'Lead', description: 'Sales leads and prospects' },
      { name: 'Other', description: 'Miscellaneous records' },
    ]);
  }

  async seedDemoUsers(): Promise<void> {
    // Check if demo users already exist
    const [existingAdmin] = await db.select().from(users).where(eq(users.username, 'admin'));
    if (existingAdmin) return;

    // Create demo users with hashed passwords
    const demoUsers = [
      { username: 'admin', password: 'admin123', email: 'admin@lrpdatavault.com', firstName: 'System', lastName: 'Admin', role: 'admin' as RoleType },
      { username: 'dataentry', password: 'data123', email: 'data@lrpdatavault.com', firstName: 'Data', lastName: 'Entry', role: 'data_entry' as RoleType },
      { username: 'analyst', password: 'analyst123', email: 'analyst@lrpdatavault.com', firstName: 'Data', lastName: 'Analyst', role: 'analyst' as RoleType },
      { username: 'dataassistant', password: 'assistant123', email: 'assistant@lrpdatavault.com', firstName: 'Data Entry', lastName: 'Assistant', role: 'data_entry' as RoleType },
    ];

    for (const userData of demoUsers) {
      await this.createUserWithCredentials(userData);
    }

    console.log('Demo users created: admin/admin123, dataentry/data123, analyst/analyst123');
  }

  // Incident report operations
  async getIncidentReports(options: { 
    page?: number; 
    limit?: number; 
    search?: string; 
    crime?: string; 
    province?: string; 
    institution?: string;
    dateFrom?: Date;
    dateTo?: Date;
  } = {}): Promise<{ reports: IncidentReport[], total: number }> {
    const { page = 1, limit = 20, search, crime, province, institution, dateFrom, dateTo } = options;
    const offset = (page - 1) * limit;

    let conditions = [];
    
    if (crime && crime !== 'all') {
      conditions.push(eq(incidentReports.crime, crime));
    }
    if (province && province !== 'all') {
      conditions.push(eq(incidentReports.province, province));
    }
    if (institution && institution !== 'all') {
      conditions.push(eq(incidentReports.institution, institution));
    }
    if (dateFrom) {
      conditions.push(sql`${incidentReports.incidentDate} >= ${dateFrom}`);
    }
    if (dateTo) {
      conditions.push(sql`${incidentReports.incidentDate} <= ${dateTo}`);
    }
    if (search) {
      conditions.push(
        or(
          ilike(incidentReports.victimName, `%${search}%`),
          ilike(incidentReports.martusCode, `%${search}%`),
          ilike(incidentReports.perpetrator, `%${search}%`),
          ilike(incidentReports.summary, `%${search}%`)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const reports = await db.select()
      .from(incidentReports)
      .where(whereClause)
      .orderBy(desc(incidentReports.sn))
      .limit(limit)
      .offset(offset);

    const [countResult] = await db.select({ count: sql<number>`count(*)` })
      .from(incidentReports)
      .where(whereClause);

    return {
      reports,
      total: Number(countResult?.count || 0),
    };
  }

  async getIncidentReport(id: string): Promise<IncidentReport | undefined> {
    const [report] = await db.select().from(incidentReports).where(eq(incidentReports.id, id));
    return report || undefined;
  }

  async createIncidentReport(data: InsertIncidentReport): Promise<IncidentReport> {
    const [report] = await db.insert(incidentReports).values(data).returning();
    return report;
  }

  async bulkCreateIncidentReports(data: InsertIncidentReport[]): Promise<{ inserted: number; skipped: number }> {
    let inserted = 0;
    let skipped = 0;
    
    for (const item of data) {
      try {
        // Check if SN already exists
        const [existing] = await db.select().from(incidentReports).where(eq(incidentReports.sn, item.sn));
        if (existing) {
          skipped++;
          continue;
        }
        await db.insert(incidentReports).values(item);
        inserted++;
      } catch (error) {
        skipped++;
      }
    }
    
    return { inserted, skipped };
  }

  async getIncidentAnalytics(filters: { 
    crime?: string; 
    province?: string; 
    institution?: string;
    dateFrom?: Date;
    dateTo?: Date;
  } = {}): Promise<{
    totalIncidents: number;
    incidentsByProvince: { name: string; count: number }[];
    incidentsByCrime: { name: string; count: number }[];
    incidentsByInstitution: { name: string; count: number }[];
    ageDistribution: { range: string; count: number }[];
    incidentsByMonth: { month: string; incidents: number }[];
  }> {
    try {
      let conditions: any[] = [];
      
      if (filters.crime && filters.crime !== 'all') {
        conditions.push(eq(incidentReports.crime, filters.crime));
      }
      if (filters.province && filters.province !== 'all') {
        conditions.push(eq(incidentReports.province, filters.province));
      }
      if (filters.institution && filters.institution !== 'all') {
        conditions.push(eq(incidentReports.institution, filters.institution));
      }
      if (filters.dateFrom) {
        conditions.push(sql`${incidentReports.incidentDate} >= ${filters.dateFrom}`);
      }
      if (filters.dateTo) {
        conditions.push(sql`${incidentReports.incidentDate} <= ${filters.dateTo}`);
      }

      // Build query base - don't pass undefined to and()
      const buildQuery = () => db.select().from(incidentReports);

      // Total count
      const totalQuery = db.select({ count: sql<number>`count(*)::int` }).from(incidentReports);
      if (conditions.length > 0) {
        totalQuery.where(and(...conditions));
      }
      const [totalResult] = await totalQuery;

      // By Province - sorted by count descending
      const provinceQuery = db.select({
        name: incidentReports.province,
        count: sql<number>`count(*)::int`,
      }).from(incidentReports);
      if (conditions.length > 0) {
        provinceQuery.where(and(...conditions));
      }
      const byProvince = await provinceQuery
        .groupBy(incidentReports.province)
        .orderBy(sql`count(*) DESC`);

      // By Crime - sorted by count descending
      const crimeQuery = db.select({
        name: incidentReports.crime,
        count: sql<number>`count(*)::int`,
      }).from(incidentReports);
      if (conditions.length > 0) {
        crimeQuery.where(and(...conditions));
      }
      const byCrime = await crimeQuery
        .groupBy(incidentReports.crime)
        .orderBy(sql`count(*) DESC`);

      // By Institution - sorted by count descending
      const instQuery = db.select({
        name: incidentReports.institution,
        count: sql<number>`count(*)::int`,
      }).from(incidentReports);
      if (conditions.length > 0) {
        instQuery.where(and(...conditions));
      }
      const byInstitution = await instQuery
        .groupBy(incidentReports.institution)
        .orderBy(sql`count(*) DESC`);


      // By Age Group using raw SQL for better compatibility
      const ageGroupSql = sql`CASE 
        WHEN ${incidentReports.age} < 18 THEN 'Under 18'
        WHEN ${incidentReports.age} >= 18 AND ${incidentReports.age} <= 25 THEN '18-25'
        WHEN ${incidentReports.age} >= 26 AND ${incidentReports.age} <= 35 THEN '26-35'
        WHEN ${incidentReports.age} >= 36 AND ${incidentReports.age} <= 50 THEN '36-50'
        WHEN ${incidentReports.age} > 50 THEN 'Over 50'
        ELSE 'Unknown'
      END`;
      
      const ageQuery = db.select({
        ageGroup: sql<string>`${ageGroupSql}`,
        count: sql<number>`count(*)::int`,
      }).from(incidentReports);
      if (conditions.length > 0) {
        ageQuery.where(and(...conditions));
      }
      const byAgeGroup = await ageQuery.groupBy(ageGroupSql);

      // By Month (Year-Month combination for timeline)
      const monthConditions = [...conditions, sql`${incidentReports.incidentDate} IS NOT NULL`];
      const byMonth = await db.select({
        month: sql<string>`TO_CHAR(${incidentReports.incidentDate}, 'YYYY-MM')`,
        count: sql<number>`count(*)::int`,
      })
        .from(incidentReports)
        .where(and(...monthConditions))
        .groupBy(sql`TO_CHAR(${incidentReports.incidentDate}, 'YYYY-MM')`)
        .orderBy(sql`TO_CHAR(${incidentReports.incidentDate}, 'YYYY-MM')`);

      return {
        totalIncidents: Number(totalResult?.count || 0),
        incidentsByProvince: (byProvince || []).map(d => ({ name: d.name || 'Unknown', count: Number(d.count || 0) })),
        incidentsByCrime: (byCrime || []).map(d => ({ name: d.name || 'Unknown', count: Number(d.count || 0) })),
        incidentsByInstitution: (byInstitution || []).map(d => ({ name: d.name || 'Unknown', count: Number(d.count || 0) })),
        ageDistribution: (byAgeGroup || []).map(d => ({ range: d.ageGroup || 'Unknown', count: Number(d.count || 0) })),
        incidentsByMonth: (byMonth || []).map(d => ({ month: d.month || 'Unknown', incidents: Number(d.count || 0) })),
      };
    } catch (error) {
      console.error("Error in getIncidentAnalytics:", error);
      // Return empty results on error
      return {
        totalIncidents: 0,
        incidentsByProvince: [],
        incidentsByCrime: [],
        incidentsByInstitution: [],
        ageDistribution: [],
        incidentsByMonth: [],
      };
    }
  }

  async getCrimeTypes(): Promise<CrimeType[]> {
    return db.select().from(crimeTypes).where(eq(crimeTypes.isActive, true));
  }

  async getProvinces(): Promise<Province[]> {
    return db.select().from(provinces).where(eq(provinces.isActive, true));
  }

  async getDistricts(provinceId?: string): Promise<District[]> {
    if (provinceId) {
      return db.select().from(districts).where(
        and(eq(districts.provinceId, provinceId), eq(districts.isActive, true))
      );
    }
    return db.select().from(districts).where(eq(districts.isActive, true));
  }

  async getInstitutions(): Promise<Institution[]> {
    return db.select().from(institutions).where(eq(institutions.isActive, true));
  }

  async seedIncidentLookups(): Promise<void> {
    // Check if data already exists
    const existingProvinces = await db.select().from(provinces).limit(1);
    if (existingProvinces.length > 0) return;

    // Seed provinces from the data
    const provinceNames = ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'];
    await db.insert(provinces).values(
      provinceNames.map(name => ({ name }))
    );

    // Seed crime types
    const crimeTypeNames = [
      'Extra-judicial Killing',
      'Torture',
      'Enforced Disappearance',
      'Arbitrary Detention',
      'Sexual Violence',
      'Destruction of Property',
    ];
    await db.insert(crimeTypes).values(
      crimeTypeNames.map(name => ({ name }))
    );

    // Seed institutions
    const institutionNames = [
      'Nepal Police',
      'Nepal Army',
      'Armed Police Force',
      'Unified Command',
    ];
    await db.insert(institutions).values(
      institutionNames.map(name => ({ name }))
    );

    console.log('Incident lookup tables seeded');
  }
}

export const storage = new DatabaseStorage();
