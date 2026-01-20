import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

// Role definitions for the system
export const roleEnum = ['admin', 'data_entry', 'supervisory', 'analyst', 'junior_it', 'individual_client', 'organization'] as const;
export type RoleType = typeof roleEnum[number];

// User roles table - extends auth users with role information
export const userRoles = pgTable("user_roles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  role: varchar("role", { length: 50 }).notNull().$type<RoleType>(),
  isActive: boolean("is_active").default(true),
  assignedBy: varchar("assigned_by"),
  assignedAt: timestamp("assigned_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Permissions table for granular access control
export const permissions = pgTable("permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  role: varchar("role", { length: 50 }).notNull().$type<RoleType>(),
  resource: varchar("resource", { length: 100 }).notNull(),
  canCreate: boolean("can_create").default(false),
  canRead: boolean("can_read").default(false),
  canUpdate: boolean("can_update").default(false),
  canDelete: boolean("can_delete").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Activity logs for comprehensive audit trail
export const activityLogs = pgTable("activity_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  userRole: varchar("user_role", { length: 50 }),
  actionType: varchar("action_type", { length: 50 }).notNull(),
  resource: varchar("resource", { length: 100 }),
  resourceId: varchar("resource_id"),
  details: jsonb("details"),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  status: varchar("status", { length: 20 }).default('success'),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_activity_logs_user_id").on(table.userId),
  index("idx_activity_logs_created_at").on(table.createdAt),
  index("idx_activity_logs_action_type").on(table.actionType),
]);

// Main data entries table with validation fields
export const dataEntries = pgTable("data_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  entryNumber: varchar("entry_number", { length: 50 }).notNull().unique(),
  firstName: varchar("first_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  country: varchar("country", { length: 100 }),
  zipCode: varchar("zip_code", { length: 20 }),
  category: varchar("category", { length: 100 }),
  status: varchar("status", { length: 50 }).default('pending'),
  priority: varchar("priority", { length: 20 }).default('normal'),
  notes: text("notes"),
  metadata: jsonb("metadata"),
  createdBy: varchar("created_by").notNull(),
  updatedBy: varchar("updated_by"),
  approvedBy: varchar("approved_by"),
  approvedAt: timestamp("approved_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_data_entries_status").on(table.status),
  index("idx_data_entries_created_by").on(table.createdBy),
  index("idx_data_entries_category").on(table.category),
]);

// Validation lookup tables for dropdown data
export const countries = pgTable("countries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code", { length: 3 }).notNull().unique(),
  name: varchar("name", { length: 100 }).notNull(),
  isActive: boolean("is_active").default(true),
});

export const states = pgTable("states", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  countryCode: varchar("country_code", { length: 3 }).notNull(),
  code: varchar("code", { length: 10 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  isActive: boolean("is_active").default(true),
});

export const cities = pgTable("cities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  stateCode: varchar("state_code", { length: 10 }).notNull(),
  countryCode: varchar("country_code", { length: 3 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  isActive: boolean("is_active").default(true),
});

export const categories = pgTable("categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Lookup tables for incident reports
export const crimeTypes = pgTable("crime_types", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 200 }).notNull().unique(),
  isActive: boolean("is_active").default(true),
});

export const provinces = pgTable("provinces", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull().unique(),
  isActive: boolean("is_active").default(true),
});

export const districts = pgTable("districts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull(),
  provinceId: varchar("province_id"),
  isActive: boolean("is_active").default(true),
});

export const institutions = pgTable("institutions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 200 }).notNull().unique(),
  isActive: boolean("is_active").default(true),
});

// Documents table for case document storage with full-text search
export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fileName: varchar("file_name", { length: 500 }).notNull(),
  originalName: varchar("original_name", { length: 500 }).notNull(),
  mimeType: varchar("mime_type", { length: 100 }),
  fileSize: integer("file_size"),
  extractedText: text("extracted_text"),
  searchVector: text("search_vector"), // Will store tsvector as text, cast in queries
  extractedFields: jsonb("extracted_fields"), // Parsed fields: victimName, dates, locations, etc.
  linkedIncidentId: varchar("linked_incident_id"), // Link to incident_reports if fields extracted
  status: varchar("status", { length: 50 }).default('processed'), // pending, processed, failed, linked
  processingNotes: text("processing_notes"),
  uploadedBy: varchar("uploaded_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_documents_status").on(table.status),
  index("idx_documents_linked_incident").on(table.linkedIncidentId),
  index("idx_documents_uploaded_by").on(table.uploadedBy),
]);

// Incident reports table - main data from human rights database
export const incidentReports = pgTable("incident_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sn: integer("sn").notNull().unique(),
  martusCode: varchar("martus_code", { length: 50 }),
  crime: varchar("crime", { length: 200 }).notNull(),
  victimName: varchar("victim_name", { length: 255 }).notNull(),
  incidentDate: timestamp("incident_date"),
  age: integer("age"),
  district: varchar("district", { length: 100 }),
  province: varchar("province", { length: 100 }),
  institution: varchar("institution", { length: 200 }),
  barracks: varchar("barracks", { length: 255 }),
  perpetrator: text("perpetrator"),
  summary: text("summary"),
  source: varchar("source", { length: 100 }),
  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_incident_reports_crime").on(table.crime),
  index("idx_incident_reports_province").on(table.province),
  index("idx_incident_reports_district").on(table.district),
  index("idx_incident_reports_institution").on(table.institution),
  index("idx_incident_reports_date").on(table.incidentDate),
]);

// Relations
export const userRolesRelations = relations(userRoles, ({ one }) => ({}));

export const dataEntriesRelations = relations(dataEntries, ({ one }) => ({}));

// Zod schemas for validation
export const insertUserRoleSchema = createInsertSchema(userRoles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({
  id: true,
  createdAt: true,
});

export const insertDataEntrySchema = createInsertSchema(dataEntries).omit({
  id: true,
  entryNumber: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  country: z.string().min(1, "Country is required"),
  category: z.string().min(1, "Category is required"),
});

export const insertCountrySchema = createInsertSchema(countries).omit({ id: true });
export const insertStateSchema = createInsertSchema(states).omit({ id: true });
export const insertCitySchema = createInsertSchema(cities).omit({ id: true });
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true, createdAt: true });

export const insertIncidentReportSchema = createInsertSchema(incidentReports).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  victimName: z.string().min(1, "Victim name is required"),
  crime: z.string().min(1, "Crime type is required"),
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCrimeTypeSchema = createInsertSchema(crimeTypes).omit({ id: true });
export const insertProvinceSchema = createInsertSchema(provinces).omit({ id: true });
export const insertDistrictSchema = createInsertSchema(districts).omit({ id: true });
export const insertInstitutionSchema = createInsertSchema(institutions).omit({ id: true });

// Types
export type InsertUserRole = z.infer<typeof insertUserRoleSchema>;
export type UserRole = typeof userRoles.$inferSelect;

export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type ActivityLog = typeof activityLogs.$inferSelect;

export type InsertDataEntry = z.infer<typeof insertDataEntrySchema>;
export type DataEntry = typeof dataEntries.$inferSelect;

export type Country = typeof countries.$inferSelect;
export type State = typeof states.$inferSelect;
export type City = typeof cities.$inferSelect;
export type Category = typeof categories.$inferSelect;

export type InsertIncidentReport = z.infer<typeof insertIncidentReportSchema>;
export type IncidentReport = typeof incidentReports.$inferSelect;

export type CrimeType = typeof crimeTypes.$inferSelect;
export type Province = typeof provinces.$inferSelect;
export type District = typeof districts.$inferSelect;
export type Institution = typeof institutions.$inferSelect;

export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;
