import { Badge } from "@/components/ui/badge";
import { roleLabels, roleColors } from "@/lib/role-utils";
import type { RoleType } from "@shared/schema";
import { Shield, Users, FileEdit, BarChart3, Wrench, User, Building2 } from "lucide-react";

const roleIcons: Record<RoleType, React.ReactNode> = {
  admin: <Shield className="h-3 w-3" />,
  data_entry: <FileEdit className="h-3 w-3" />,
  supervisory: <Users className="h-3 w-3" />,
  analyst: <BarChart3 className="h-3 w-3" />,
  junior_it: <Wrench className="h-3 w-3" />,
  individual_client: <User className="h-3 w-3" />,
  organization: <Building2 className="h-3 w-3" />,
};

interface RoleBadgeProps {
  role: RoleType;
  showIcon?: boolean;
  size?: "sm" | "default";
}

export function RoleBadge({ role, showIcon = true, size = "default" }: RoleBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={`${roleColors[role]} ${size === "sm" ? "text-xs px-2 py-0.5" : ""} flex items-center gap-1`}
      data-testid={`badge-role-${role}`}
    >
      {showIcon && roleIcons[role]}
      {roleLabels[role]}
    </Badge>
  );
}
