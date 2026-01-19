import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Filter,
  Activity,
  LogIn,
  LogOut,
  FileEdit,
  Eye,
  Trash2,
  UserPlus,
  Settings,
  ChevronLeft,
  ChevronRight,
  Calendar,
  RefreshCw,
} from "lucide-react";
import type { ActivityLog } from "@shared/schema";
import { roleLabels } from "@/lib/role-utils";
import type { RoleType } from "@shared/schema";

const actionTypeConfig: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  login: { label: "Login", icon: LogIn, color: "text-primary" },
  logout: { label: "Logout", icon: LogOut, color: "text-muted-foreground" },
  create: { label: "Create", icon: FileEdit, color: "text-accent" },
  read: { label: "Read", icon: Eye, color: "text-primary" },
  update: { label: "Update", icon: Settings, color: "text-chart-3" },
  delete: { label: "Delete", icon: Trash2, color: "text-destructive" },
  user_create: { label: "User Created", icon: UserPlus, color: "text-accent" },
  role_change: { label: "Role Changed", icon: Settings, color: "text-chart-4" },
};

function ActionTypeBadge({ actionType }: { actionType: string }) {
  const config = actionTypeConfig[actionType] || {
    label: actionType,
    icon: Activity,
    color: "text-muted-foreground",
  };
  const Icon = config.icon;
  return (
    <Badge variant="outline" className={`gap-1 ${config.color}`}>
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "success") {
    return (
      <Badge className="bg-accent/10 text-accent border-accent/20" variant="outline">
        Success
      </Badge>
    );
  }
  if (status === "error") {
    return (
      <Badge className="bg-destructive/10 text-destructive border-destructive/20" variant="outline">
        Error
      </Badge>
    );
  }
  return (
    <Badge className="bg-warning/10 text-warning border-warning/20" variant="outline">
      {status}
    </Badge>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <div key={i} className="flex gap-4">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-24" />
        </div>
      ))}
    </div>
  );
}

export default function ActivityLogs() {
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const limit = 15;

  const { data, isLoading, error, refetch, isFetching } = useQuery<{
    activities: ActivityLog[];
    total: number;
    page: number;
    totalPages: number;
  }>({
    queryKey: [
      "/api/activity-logs",
      { page, limit, search, actionType: actionFilter, role: roleFilter },
    ],
    refetchInterval: 30000,
  });

  const activities = data?.activities || [];
  const totalPages = data?.totalPages || 1;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="h-6 w-6" />
            Activity Logs
          </h1>
          <p className="text-muted-foreground">
            Comprehensive audit trail of all system actions
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => refetch()}
          disabled={isFetching}
          data-testid="button-refresh"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search logs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search-logs"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger className="w-[150px]" data-testid="select-action-filter">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Action" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="login">Login</SelectItem>
                  <SelectItem value="logout">Logout</SelectItem>
                  <SelectItem value="create">Create</SelectItem>
                  <SelectItem value="read">Read</SelectItem>
                  <SelectItem value="update">Update</SelectItem>
                  <SelectItem value="delete">Delete</SelectItem>
                </SelectContent>
              </Select>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-[180px]" data-testid="select-role-filter">
                  <SelectValue placeholder="Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="admin">Administrator</SelectItem>
                  <SelectItem value="data_entry">Data Entry</SelectItem>
                  <SelectItem value="supervisory">Supervisory</SelectItem>
                  <SelectItem value="analyst">Analyst</SelectItem>
                  <SelectItem value="junior_it">Junior IT</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <TableSkeleton />
          ) : error ? (
            <div className="py-8 text-center text-muted-foreground">
              Failed to load activity logs. Please try again.
            </div>
          ) : activities.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
                <Activity className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="font-medium mb-1">No activity logs found</h3>
              <p className="text-sm text-muted-foreground">
                {search || actionFilter !== "all"
                  ? "Try adjusting your filters"
                  : "Activity will appear here as users interact with the system"}
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>User Role</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Resource</TableHead>
                      <TableHead>Details</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>IP Address</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activities.map((log) => (
                      <TableRow key={log.id} data-testid={`row-log-${log.id}`}>
                        <TableCell className="whitespace-nowrap">
                          <div className="flex items-center gap-2 text-sm">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            {log.createdAt
                              ? new Date(log.createdAt).toLocaleString()
                              : "-"}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">
                            {log.userRole
                              ? roleLabels[log.userRole as RoleType] || log.userRole
                              : "Unknown"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <ActionTypeBadge actionType={log.actionType} />
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {log.resource || "-"}
                          {log.resourceId && (
                            <span className="text-muted-foreground ml-1">
                              ({log.resourceId.slice(0, 8)}...)
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                          {log.details
                            ? typeof log.details === "object"
                              ? JSON.stringify(log.details).slice(0, 50)
                              : String(log.details).slice(0, 50)
                            : "-"}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={log.status || "success"} />
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {log.ipAddress || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="flex items-center justify-between mt-4">
                <p className="text-sm text-muted-foreground">
                  Showing {activities.length} of {data?.total || 0} entries
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    data-testid="button-prev-page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    data-testid="button-next-page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
