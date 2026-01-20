import { useLocation, Link } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  FileEdit,
  ClipboardList,
  BarChart3,
  Users,
  Settings,
  LogOut,
  Shield,
  Activity,
  Database,
  Eye,
  FileText,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useUserRole } from "@/hooks/use-user-role";
import { RoleBadge } from "@/components/role-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { isInternalUser, canEdit, canViewLogs, canManageUsers, canAccessTableau, isExternalUser } from "@/lib/role-utils";
import type { RoleType } from "@shared/schema";

const internalMenuItems = [
  {
    title: "Dashboard",
    url: "/",
    icon: LayoutDashboard,
    roles: ["admin", "data_entry", "supervisory", "analyst", "junior_it"] as RoleType[],
  },
  {
    title: "Data Entry",
    url: "/data-entry",
    icon: FileEdit,
    roles: ["admin", "data_entry", "supervisory"] as RoleType[],
  },
  {
    title: "Cases",
    url: "/records",
    icon: ClipboardList,
    roles: ["admin", "data_entry", "supervisory", "analyst", "junior_it"] as RoleType[],
  },
  {
    title: "Documents",
    url: "/documents",
    icon: FileText,
    roles: ["admin", "data_entry", "supervisory", "analyst", "junior_it"] as RoleType[],
  },
  {
    title: "Activity Logs",
    url: "/activity-logs",
    icon: Activity,
    roles: ["admin", "supervisory", "analyst", "junior_it"] as RoleType[],
  },
  {
    title: "Analytics",
    url: "/analytics",
    icon: BarChart3,
    roles: ["admin", "analyst", "supervisory"] as RoleType[],
  },
];

const adminMenuItems = [
  {
    title: "User Management",
    url: "/admin/users",
    icon: Users,
    roles: ["admin"] as RoleType[],
  },
  {
    title: "System Settings",
    url: "/admin/settings",
    icon: Settings,
    roles: ["admin"] as RoleType[],
  },
];

const externalMenuItems = [
  {
    title: "Dashboard",
    url: "/",
    icon: LayoutDashboard,
    roles: ["individual_client", "organization"] as RoleType[],
  },
  {
    title: "View Cases",
    url: "/records",
    icon: Eye,
    roles: ["individual_client", "organization"] as RoleType[],
  },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { user, logout, isLoggingOut } = useAuth();
  const { role } = useUserRole();

  if (!role) return null;

  const menuItems = isExternalUser(role) ? externalMenuItems : internalMenuItems;
  const filteredMenuItems = menuItems.filter((item) => item.roles.includes(role));
  const filteredAdminItems = adminMenuItems.filter((item) => item.roles.includes(role));

  const getInitials = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    return user?.email?.[0]?.toUpperCase() || "U";
  };

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg tracking-wide">LRP DATA VAULT</h2>
            <p className="text-xs text-muted-foreground">Enterprise System</p>
          </div>
        </div>
      </SidebarHeader>

      <Separator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {filteredMenuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {filteredAdminItems.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="flex items-center gap-2">
              <Shield className="h-3 w-3" />
              Administration
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {filteredAdminItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={location === item.url}
                      data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      <Link href={item.url}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <Avatar className="h-9 w-9">
            <AvatarImage src={user?.profileImageUrl || ""} alt={user?.firstName || "User"} />
            <AvatarFallback className="bg-primary text-primary-foreground text-sm">
              {getInitials()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate" data-testid="text-user-name">
              {user?.firstName} {user?.lastName}
            </p>
            <RoleBadge role={role} size="sm" showIcon={false} />
          </div>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start gap-2"
          onClick={() => logout()}
          disabled={isLoggingOut}
          data-testid="button-logout"
        >
          <LogOut className="h-4 w-4" />
          {isLoggingOut ? "Signing out..." : "Sign Out"}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
