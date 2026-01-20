import { useAuth } from "@/hooks/use-auth";
import { useUserRole } from "@/hooks/use-user-role";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  FileEdit,
  ClipboardList,
  Activity,
  BarChart3,
  Users,
  CheckCircle,
  Clock,
  AlertTriangle,
  ArrowRight,
  Eye,
  TrendingUp,
  Calendar,
  FileText,
} from "lucide-react";
import { isExternalUser, canEdit, canViewLogs, canManageUsers } from "@/lib/role-utils";
import { RoleBadge } from "@/components/role-badge";

interface DashboardStats {
  totalRecords: number;
  pendingRecords: number;
  approvedRecords: number;
  recentActivity: number;
  myRecords?: number;
  totalCases: number;
  crimeTypeBreakdown: { name: string; count: number }[];
  recentCases: { id: string; victimName: string; crime: string; date: string }[];
}

const statCardColors = {
  primary: "bg-primary/10 text-primary",
  destructive: "bg-destructive/10 text-destructive",
  warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
};

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  loading,
  color = "primary",
}: {
  title: string;
  value: number | string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  trend?: { value: number; positive: boolean };
  loading?: boolean;
  color?: keyof typeof statCardColors;
}) {
  if (loading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            <Skeleton className="h-4 w-24" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-16 mb-1" />
          <Skeleton className="h-3 w-32" />
        </CardContent>
      </Card>
    );
  }

  const accentBg = color === "primary" ? "bg-primary" : color === "destructive" ? "bg-destructive" : color === "warning" ? "bg-amber-500" : "bg-emerald-500";

  return (
    <Card className="hover-elevate overflow-visible relative">
      <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-lg ${accentBg}`} />
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2 pl-5">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${statCardColors[color]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent className="pl-5">
        <div className="text-2xl font-bold" data-testid={`stat-${title.toLowerCase().replace(/\s+/g, "-")}`}>
          {value}
        </div>
        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
          {trend && (
            <span className={trend.positive ? "text-emerald-600" : "text-destructive"}>
              <TrendingUp className={`h-3 w-3 inline ${!trend.positive && "rotate-180"}`} />
              {trend.value}%
            </span>
          )}
          {description}
        </p>
      </CardContent>
    </Card>
  );
}

function QuickAction({
  title,
  description,
  href,
  icon: Icon,
}: {
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Link href={href}>
      <Card className="hover-elevate cursor-pointer h-full" data-testid={`action-${title.toLowerCase().replace(/\s+/g, "-")}`}>
        <CardContent className="p-6 flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-medium mb-1">{title}</h3>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          <ArrowRight className="h-5 w-5 text-muted-foreground shrink-0" />
        </CardContent>
      </Card>
    </Link>
  );
}

function RecentActivityItem({
  action,
  resource,
  time,
  status,
}: {
  action: string;
  resource: string;
  time: string;
  status: "success" | "warning" | "error";
}) {
  const statusIcon = {
    success: <CheckCircle className="h-4 w-4 text-accent" />,
    warning: <Clock className="h-4 w-4 text-warning" />,
    error: <AlertTriangle className="h-4 w-4 text-destructive" />,
  };

  return (
    <div className="flex items-center gap-3 py-3 border-b last:border-0">
      {statusIcon[status]}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{action}</p>
        <p className="text-xs text-muted-foreground truncate">{resource}</p>
      </div>
      <span className="text-xs text-muted-foreground whitespace-nowrap">{time}</span>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { role, isLoading: roleLoading } = useUserRole();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
    enabled: !!role,
  });

  const { data: recentActivity } = useQuery<{
    activities: Array<{
      id: string;
      actionType: string;
      resource: string;
      createdAt: string;
      status: string;
    }>;
  }>({
    queryKey: ["/api/activity-logs", { limit: 5 }],
    enabled: !!role && canViewLogs(role),
  });

  if (roleLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <StatCard key={i} title="" value="" description="" icon={FileText} loading />
          ))}
        </div>
      </div>
    );
  }

  const isExternal = role ? isExternalUser(role) : false;

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="rounded-lg bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border border-primary/10 p-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-3xl tracking-wide" data-testid="text-dashboard-title">
              WELCOME BACK, {(user?.firstName || "User").toUpperCase()}
            </h1>
            <p className="text-muted-foreground">
              Here's what's happening with your data today.
            </p>
          </div>
          {role && <RoleBadge role={role} />}
        </div>
      </div>

      {isExternal && (
        <Alert className="border-primary/20 bg-primary/5">
          <Eye className="h-4 w-4 text-primary" />
          <AlertDescription className="text-primary">
            You have read-only access to view your records. Contact an administrator for any changes.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Cases"
          value={stats?.totalCases || 0}
          description="Documented violations"
          icon={ClipboardList}
          loading={statsLoading}
          color="primary"
        />
        <StatCard
          title="Violation Types"
          value={stats?.crimeTypeBreakdown?.length || 0}
          description="Unique categories"
          icon={AlertTriangle}
          loading={statsLoading}
          color="destructive"
        />
        <StatCard
          title="Recent Activity"
          value={stats?.recentActivity || 0}
          description="Actions this week"
          icon={Activity}
          loading={statsLoading}
          color="warning"
        />
        <StatCard
          title="Data Entries"
          value={stats?.approvedRecords || 0}
          description="Verified records"
          icon={CheckCircle}
          loading={statsLoading}
          color="success"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks based on your role</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {role && canEdit(role) && (
                <QuickAction
                  title="New Data Entry"
                  description="Create a new record with validated fields"
                  href="/data-entry"
                  icon={FileEdit}
                />
              )}
              <QuickAction
                title="View Records"
                description="Browse and search all data entries"
                href="/records"
                icon={ClipboardList}
              />
              {role && canViewLogs(role) && (
                <QuickAction
                  title="Activity Logs"
                  description="Review recent system activity"
                  href="/activity-logs"
                  icon={Activity}
                />
              )}
              {role && canManageUsers(role) && (
                <QuickAction
                  title="User Management"
                  description="Manage user roles and permissions"
                  href="/admin/users"
                  icon={Users}
                />
              )}
            </CardContent>
          </Card>

          {role && canViewLogs(role) && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                <div>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>Latest actions in the system</CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/activity-logs">View All</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {recentActivity?.activities?.length ? (
                  <div className="divide-y">
                    {recentActivity.activities.slice(0, 5).map((activity) => (
                      <RecentActivityItem
                        key={activity.id}
                        action={activity.actionType}
                        resource={activity.resource || "System"}
                        time={new Date(activity.createdAt).toLocaleTimeString()}
                        status={activity.status === "success" ? "success" : "warning"}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No recent activity to display
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Top Violation Types
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {statsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </div>
              ) : stats?.crimeTypeBreakdown?.length ? (
                stats.crimeTypeBreakdown.map((crime, idx) => {
                  const percentage = stats.totalCases > 0 ? Math.round((crime.count / stats.totalCases) * 100) : 0;
                  const chartColors = ["bg-destructive", "bg-amber-500", "bg-primary", "bg-emerald-500", "bg-purple-500"];
                  const barColor = chartColors[idx % chartColors.length];
                  return (
                    <div key={idx}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-muted-foreground truncate flex-1">{crime.name}</span>
                        <span className="font-medium ml-2">{crime.count}</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div className={`h-full ${barColor} opacity-80 rounded-full`} style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-muted-foreground">No data available</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Recent Cases
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/records">View All</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : stats?.recentCases?.length ? (
                <div className="space-y-3">
                  {stats.recentCases.map((caseItem) => (
                    <div key={caseItem.id} className="flex items-start gap-3 py-2 border-b last:border-0">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{caseItem.victimName}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs bg-destructive/10 text-destructive border-destructive/20">
                            {caseItem.crime}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{caseItem.date}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground py-4 text-center">No cases documented yet</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
