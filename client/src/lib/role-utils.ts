import type { RoleType } from "@shared/schema";

export const roleLabels: Record<RoleType, string> = {
  admin: "Administrator",
  data_entry: "Data Entry Personnel",
  supervisory: "Supervisory Data Clerk",
  analyst: "Analyst",
  junior_it: "Junior IT Assistant",
  individual_client: "Individual Client",
  organization: "Organization",
};

export const roleColors: Record<RoleType, string> = {
  admin: "bg-destructive text-destructive-foreground",
  data_entry: "bg-primary text-primary-foreground",
  supervisory: "bg-secondary text-secondary-foreground",
  analyst: "bg-accent text-accent-foreground",
  junior_it: "bg-muted text-muted-foreground",
  individual_client: "bg-chart-3/20 text-foreground",
  organization: "bg-chart-4/20 text-foreground",
};

export const isInternalUser = (role: RoleType): boolean => {
  return ["admin", "data_entry", "supervisory", "analyst", "junior_it"].includes(role);
};

export const isExternalUser = (role: RoleType): boolean => {
  return ["individual_client", "organization"].includes(role);
};

export const canEdit = (role: RoleType): boolean => {
  return ["admin", "data_entry", "supervisory"].includes(role);
};

export const canApprove = (role: RoleType): boolean => {
  return ["admin", "supervisory"].includes(role);
};

export const canViewLogs = (role: RoleType): boolean => {
  return ["admin", "supervisory", "analyst", "junior_it"].includes(role);
};

export const canManageUsers = (role: RoleType): boolean => {
  return role === "admin";
};

export const canAccessTableau = (role: RoleType): boolean => {
  return ["admin", "analyst", "supervisory"].includes(role);
};
