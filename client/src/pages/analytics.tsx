import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  PieChart,
  TrendingUp,
  Download,
  ExternalLink,
  Info,
  RefreshCw,
  Calendar,
  Users,
  FileText,
  CheckCircle,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";

const COLORS = ["hsl(214, 100%, 40%)", "hsl(145, 63%, 42%)", "hsl(36, 100%, 50%)", "hsl(262, 52%, 47%)", "hsl(6, 78%, 57%)"];

interface AnalyticsData {
  entriesByCategory: Array<{ name: string; count: number }>;
  entriesByStatus: Array<{ name: string; value: number }>;
  entriesByMonth: Array<{ month: string; entries: number; approved: number }>;
  summary: {
    totalEntries: number;
    approvalRate: number;
    avgEntriesPerDay: number;
    activeUsers: number;
  };
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </CardContent>
    </Card>
  );
}

export default function Analytics() {
  const { data, isLoading, refetch, isFetching } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics"],
  });

  const entriesByCategory = data?.entriesByCategory || [
    { name: "Customer", count: 45 },
    { name: "Vendor", count: 32 },
    { name: "Partner", count: 28 },
    { name: "Internal", count: 15 },
    { name: "Other", count: 8 },
  ];

  const entriesByStatus = data?.entriesByStatus || [
    { name: "Approved", value: 65 },
    { name: "Pending", value: 25 },
    { name: "Rejected", value: 10 },
  ];

  const entriesByMonth = data?.entriesByMonth || [
    { month: "Aug", entries: 45, approved: 38 },
    { month: "Sep", entries: 52, approved: 45 },
    { month: "Oct", entries: 48, approved: 42 },
    { month: "Nov", entries: 61, approved: 55 },
    { month: "Dec", entries: 55, approved: 48 },
    { month: "Jan", entries: 67, approved: 60 },
  ];

  const summary = data?.summary || {
    totalEntries: 328,
    approvalRate: 87,
    avgEntriesPerDay: 8.2,
    activeUsers: 24,
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6" />
            Analytics Dashboard
          </h1>
          <p className="text-muted-foreground">
            Data visualization and insights from your records
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            data-testid="button-refresh"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="outline" data-testid="button-export">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Entries"
          value={summary.totalEntries}
          description="All time records"
          icon={FileText}
        />
        <StatCard
          title="Approval Rate"
          value={`${summary.approvalRate}%`}
          description="Successfully approved"
          icon={CheckCircle}
        />
        <StatCard
          title="Daily Average"
          value={summary.avgEntriesPerDay}
          description="Entries per day"
          icon={TrendingUp}
        />
        <StatCard
          title="Active Users"
          value={summary.activeUsers}
          description="This month"
          icon={Users}
        />
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
          <TabsTrigger value="categories" data-testid="tab-categories">Categories</TabsTrigger>
          <TabsTrigger value="tableau" data-testid="tab-tableau">Tableau Dashboard</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Entries Over Time</CardTitle>
                <CardDescription>Monthly data entry and approval trends</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={entriesByMonth}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="month" className="text-xs" />
                      <YAxis className="text-xs" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "0.5rem",
                        }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="entries"
                        stroke="hsl(214, 100%, 40%)"
                        strokeWidth={2}
                        name="Total Entries"
                      />
                      <Line
                        type="monotone"
                        dataKey="approved"
                        stroke="hsl(145, 63%, 42%)"
                        strokeWidth={2}
                        name="Approved"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Status Distribution</CardTitle>
                <CardDescription>Current status of all records</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={entriesByStatus}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}%`}
                      >
                        {entriesByStatus.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "0.5rem",
                        }}
                      />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="categories" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Entries by Category</CardTitle>
              <CardDescription>Distribution of records across categories</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={entriesByCategory} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" className="text-xs" />
                    <YAxis dataKey="name" type="category" width={100} className="text-xs" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "0.5rem",
                      }}
                    />
                    <Bar dataKey="count" fill="hsl(214, 100%, 40%)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tableau" className="space-y-6">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>Tableau Integration</AlertTitle>
            <AlertDescription>
              Connect your Tableau dashboard for advanced data visualization. Configure your Tableau
              embed URL in the admin settings to enable this feature.
            </AlertDescription>
          </Alert>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="h-5 w-5" />
                Tableau Dashboard
              </CardTitle>
              <CardDescription>
                Embedded Tableau visualization for comprehensive data analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="aspect-video bg-muted rounded-lg flex items-center justify-center border-2 border-dashed border-muted-foreground/20">
                <div className="text-center p-8">
                  <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <BarChart3 className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">Tableau Dashboard</h3>
                  <p className="text-sm text-muted-foreground mb-4 max-w-md">
                    Configure your Tableau embed URL to display interactive dashboards with full
                    filtering and drill-down capabilities.
                  </p>
                  <Button variant="outline">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Configure Tableau
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
