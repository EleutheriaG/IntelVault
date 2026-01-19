import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  PieChart as PieChartIcon,
  Download,
  RefreshCw,
  Search,
  Filter,
  MapPin,
  Scale,
  Users,
  Calendar,
  Building2,
  AlertTriangle,
  ChevronDown,
  ArrowLeft,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { useLocation } from "wouter";

const COLORS = [
  "hsl(214, 100%, 40%)",  // Blue
  "hsl(145, 63%, 42%)",   // Green
  "hsl(36, 100%, 50%)",   // Orange
  "hsl(262, 52%, 47%)",   // Purple
  "hsl(6, 78%, 57%)",     // Red
  "hsl(180, 70%, 40%)",   // Teal
  "hsl(330, 70%, 50%)",   // Pink
  "hsl(45, 90%, 50%)",    // Yellow
  "hsl(280, 60%, 55%)",   // Violet
  "hsl(150, 60%, 45%)",   // Emerald
];

interface LookupItem {
  id: number;
  name: string;
}

interface AnalyticsSummary {
  totalIncidents: number;
  incidentsByProvince: Array<{ name: string; count: number }>;
  incidentsByCrime: Array<{ name: string; count: number }>;
  incidentsByMonth: Array<{ month: string; incidents: number }>;
  incidentsByInstitution: Array<{ name: string; count: number }>;
  ageDistribution: Array<{ range: string; count: number }>;
  recentIncidents: Array<{
    id: string;
    victimName: string;
    crime: string;
    province: string;
    date: string;
  }>;
}

interface Filters {
  crime: string;
  province: string;
  institution: string;
  dateFrom: string;
  dateTo: string;
  search: string;
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color = "primary",
}: {
  title: string;
  value: string | number;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  color?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className={`h-4 w-4 text-${color}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </CardContent>
    </Card>
  );
}

export default function Analytics() {
  const [, navigate] = useLocation();
  const [filters, setFilters] = useState<Filters>({
    crime: "",
    province: "",
    institution: "",
    dateFrom: "",
    dateTo: "",
    search: "",
  });
  const [showFilters, setShowFilters] = useState(true);

  // Build query params for analytics API
  const buildQueryString = () => {
    const params = new URLSearchParams();
    if (filters.crime && filters.crime !== "all") params.set("crime", filters.crime);
    if (filters.province && filters.province !== "all") params.set("province", filters.province);
    if (filters.institution && filters.institution !== "all") params.set("institution", filters.institution);
    if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
    if (filters.dateTo) params.set("dateTo", filters.dateTo);
    if (filters.search) params.set("search", filters.search);
    return params.toString();
  };
  
  const queryString = buildQueryString();
  const analyticsUrl = queryString 
    ? `/api/incidents/analytics/summary?${queryString}` 
    : "/api/incidents/analytics/summary";

  const { data: crimeTypes = [] } = useQuery<LookupItem[]>({
    queryKey: ["/api/lookups/crime-types"],
  });

  const { data: provinces = [] } = useQuery<LookupItem[]>({
    queryKey: ["/api/lookups/provinces"],
  });

  const { data: institutions = [] } = useQuery<LookupItem[]>({
    queryKey: ["/api/lookups/institutions"],
  });

  const { data: analytics, isLoading, refetch, isFetching } = useQuery<AnalyticsSummary>({
    queryKey: [analyticsUrl],
  });

  const handleFilterChange = (key: keyof Filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      crime: "",
      province: "",
      institution: "",
      dateFrom: "",
      dateTo: "",
      search: "",
    });
  };

  const hasActiveFilters = Object.values(filters).some((v) => v !== "");

  // Transform data for charts
  const incidentsByCrime = analytics?.incidentsByCrime || [];
  const incidentsByProvince = analytics?.incidentsByProvince || [];
  const incidentsByMonth = analytics?.incidentsByMonth || [];
  const incidentsByInstitution = analytics?.incidentsByInstitution || [];
  const ageDistribution = analytics?.ageDistribution || [];
  const totalIncidents = analytics?.totalIncidents || 0;
  
  // Process age distribution for charts
  const incidentsByAge = ageDistribution.map((item) => ({
    name: item.range,
    count: item.count,
  }));

  // Calculate summary stats
  const topProvince = incidentsByProvince[0]?.name || "N/A";
  const topCrime = incidentsByCrime[0]?.name || "N/A";
  const uniqueProvinces = incidentsByProvince.length;
  
  // Calculate advanced insights
  const topProvinceCount = incidentsByProvince[0]?.count || 0;
  const topProvincePercent = totalIncidents > 0 ? ((topProvinceCount / totalIncidents) * 100).toFixed(1) : "0";
  const topCrimeCount = incidentsByCrime[0]?.count || 0;
  const topCrimePercent = totalIncidents > 0 ? ((topCrimeCount / totalIncidents) * 100).toFixed(1) : "0";
  const topInstitution = incidentsByInstitution[0]?.name || "N/A";
  const topInstitutionCount = incidentsByInstitution[0]?.count || 0;
  const topInstitutionPercent = totalIncidents > 0 ? ((topInstitutionCount / totalIncidents) * 100).toFixed(1) : "0";
  
  // Age group analysis
  const mostAffectedAgeGroup = ageDistribution.reduce((prev, curr) => 
    (curr.count > (prev?.count || 0)) ? curr : prev, ageDistribution[0]);
  const mostAffectedAge = mostAffectedAgeGroup?.range || "Unknown";
  const mostAffectedAgeCount = mostAffectedAgeGroup?.count || 0;
  const mostAffectedAgePercent = totalIncidents > 0 ? ((mostAffectedAgeCount / totalIncidents) * 100).toFixed(1) : "0";
  
  // Concentration metrics
  const top3ProvincesCount = incidentsByProvince.slice(0, 3).reduce((sum, p) => sum + p.count, 0);
  const top3ProvincesPercent = totalIncidents > 0 ? ((top3ProvincesCount / totalIncidents) * 100).toFixed(1) : "0";
  const top3CrimesCount = incidentsByCrime.slice(0, 3).reduce((sum, c) => sum + c.count, 0);
  const top3CrimesPercent = totalIncidents > 0 ? ((top3CrimesCount / totalIncidents) * 100).toFixed(1) : "0";

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="mb-2 -ml-2"
            data-testid="button-back"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
          <h1 className="font-display text-3xl tracking-wide flex items-center gap-2">
            <BarChart3 className="h-7 w-7" />
            ANALYTICS & INSIGHTS
          </h1>
          <p className="text-muted-foreground">
            Comprehensive visualization of human rights violation data
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            data-testid="button-toggle-filters"
          >
            <Filter className="mr-2 h-4 w-4" />
            Filters
            <ChevronDown className={`ml-2 h-4 w-4 transition-transform ${showFilters ? "rotate-180" : ""}`} />
          </Button>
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

      {showFilters && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Filter Data</CardTitle>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} data-testid="button-clear-filters">
                  Clear All
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
              <div className="space-y-2">
                <Label htmlFor="search">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="search"
                    placeholder="Search incidents..."
                    value={filters.search}
                    onChange={(e) => handleFilterChange("search", e.target.value)}
                    className="pl-9"
                    data-testid="input-search"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Crime Type</Label>
                <Select
                  value={filters.crime}
                  onValueChange={(v) => handleFilterChange("crime", v)}
                >
                  <SelectTrigger data-testid="select-crime-filter">
                    <SelectValue placeholder="All crimes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All crimes</SelectItem>
                    {crimeTypes.map((crime) => (
                      <SelectItem key={crime.id} value={crime.name}>
                        {crime.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Province</Label>
                <Select
                  value={filters.province}
                  onValueChange={(v) => handleFilterChange("province", v)}
                >
                  <SelectTrigger data-testid="select-province-filter">
                    <SelectValue placeholder="All provinces" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All provinces</SelectItem>
                    {provinces.map((province) => (
                      <SelectItem key={province.id} value={province.name}>
                        {province.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Institution</Label>
                <Select
                  value={filters.institution}
                  onValueChange={(v) => handleFilterChange("institution", v)}
                >
                  <SelectTrigger data-testid="select-institution-filter">
                    <SelectValue placeholder="All institutions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All institutions</SelectItem>
                    {institutions.map((inst) => (
                      <SelectItem key={inst.id} value={inst.name}>
                        {inst.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Date From</Label>
                <Input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => handleFilterChange("dateFrom", e.target.value)}
                  data-testid="input-date-from"
                />
              </div>
              <div className="space-y-2">
                <Label>Date To</Label>
                <Input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => handleFilterChange("dateTo", e.target.value)}
                  data-testid="input-date-to"
                />
              </div>
            </div>
            {hasActiveFilters && (
              <div className="flex gap-2 mt-4 flex-wrap">
                {filters.crime && filters.crime !== "all" && (
                  <Badge variant="secondary" className="gap-1">
                    Crime: {filters.crime}
                  </Badge>
                )}
                {filters.province && filters.province !== "all" && (
                  <Badge variant="secondary" className="gap-1">
                    Province: {filters.province}
                  </Badge>
                )}
                {filters.institution && filters.institution !== "all" && (
                  <Badge variant="secondary" className="gap-1">
                    Institution: {filters.institution}
                  </Badge>
                )}
                {filters.dateFrom && (
                  <Badge variant="secondary" className="gap-1">
                    From: {filters.dateFrom}
                  </Badge>
                )}
                {filters.dateTo && (
                  <Badge variant="secondary" className="gap-1">
                    To: {filters.dateTo}
                  </Badge>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Incidents"
          value={totalIncidents.toLocaleString()}
          description="Documented violations"
          icon={AlertTriangle}
        />
        <StatCard
          title="Provinces Affected"
          value={uniqueProvinces}
          description="Geographic coverage"
          icon={MapPin}
        />
        <StatCard
          title="Most Affected Province"
          value={topProvince}
          description="Highest incident count"
          icon={MapPin}
        />
        <StatCard
          title="Most Common Violation"
          value={topCrime}
          description="Primary crime type"
          icon={Scale}
        />
      </div>

      {/* Key Insights Panel */}
      {!isLoading && totalIncidents > 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              Key Insights
            </CardTitle>
            <CardDescription>Automated analysis of the current data set</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <div className="space-y-2 p-3 rounded-lg bg-background/60">
                <h4 className="font-semibold text-sm text-primary flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Geographic Concentration
                </h4>
                <p className="text-sm text-muted-foreground">
                  <strong>{topProvince}</strong> accounts for <strong>{topProvincePercent}%</strong> of all documented 
                  incidents ({topProvinceCount.toLocaleString()} cases). The top 3 provinces represent 
                  <strong> {top3ProvincesPercent}%</strong> of total violations, indicating geographic concentration.
                </p>
              </div>
              
              <div className="space-y-2 p-3 rounded-lg bg-background/60">
                <h4 className="font-semibold text-sm text-primary flex items-center gap-2">
                  <Scale className="h-4 w-4" />
                  Violation Patterns
                </h4>
                <p className="text-sm text-muted-foreground">
                  <strong>{topCrime}</strong> is the most frequently documented violation type 
                  at <strong>{topCrimePercent}%</strong> ({topCrimeCount.toLocaleString()} cases). 
                  The top 3 crime categories account for <strong>{top3CrimesPercent}%</strong> of all incidents.
                </p>
              </div>
              
              <div className="space-y-2 p-3 rounded-lg bg-background/60">
                <h4 className="font-semibold text-sm text-primary flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Institutional Involvement
                </h4>
                <p className="text-sm text-muted-foreground">
                  <strong>{topInstitution}</strong> is associated with the highest number of 
                  incidents, representing <strong>{topInstitutionPercent}%</strong> of documented 
                  cases ({topInstitutionCount.toLocaleString()} incidents).
                </p>
              </div>
              
              <div className="space-y-2 p-3 rounded-lg bg-background/60">
                <h4 className="font-semibold text-sm text-primary flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Demographic Profile
                </h4>
                <p className="text-sm text-muted-foreground">
                  The <strong>{mostAffectedAge}</strong> age group is most affected, comprising 
                  <strong> {mostAffectedAgePercent}%</strong> of victims ({mostAffectedAgeCount.toLocaleString()} individuals). 
                  This demographic data can inform targeted intervention strategies.
                </p>
              </div>
              
              <div className="space-y-2 p-3 rounded-lg bg-background/60">
                <h4 className="font-semibold text-sm text-primary flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Temporal Trends
                </h4>
                <p className="text-sm text-muted-foreground">
                  {incidentsByMonth.length > 0 ? (
                    <>Data spans <strong>{incidentsByMonth.length}</strong> months of documentation. 
                    {incidentsByMonth.length >= 2 && (
                      <> The most recent month shows <strong>{incidentsByMonth[incidentsByMonth.length - 1]?.incidents || 0}</strong> incidents.</>
                    )}</>
                  ) : "Temporal data is being compiled."}
                </p>
              </div>
              
              <div className="space-y-2 p-3 rounded-lg bg-background/60">
                <h4 className="font-semibold text-sm text-primary flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Data Coverage
                </h4>
                <p className="text-sm text-muted-foreground">
                  Documentation covers <strong>{uniqueProvinces}</strong> provinces, 
                  <strong> {incidentsByCrime.length}</strong> violation types, and 
                  <strong> {incidentsByInstitution.length}</strong> institutions. 
                  A total of <strong>{totalIncidents.toLocaleString()}</strong> cases have been recorded.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview" data-testid="tab-overview">
            Index I: Case Overview
          </TabsTrigger>
          <TabsTrigger value="provincial" data-testid="tab-provincial">
            Index II: Provincial Breakdown
          </TabsTrigger>
          <TabsTrigger value="demographics" data-testid="tab-demographics">
            Index III: Demographics
          </TabsTrigger>
          <TabsTrigger value="institutions" data-testid="tab-institutions">
            Index IV: Institutions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Scale className="h-5 w-5 text-primary" />
                  Incidents by Crime Type
                </CardTitle>
                <CardDescription>Distribution of violations by category</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-[350px] flex items-center justify-center">
                    <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={incidentsByCrime} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis type="number" className="text-xs" />
                        <YAxis dataKey="name" type="category" width={140} className="text-xs" tick={{ fontSize: 11 }} />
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
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  Top Institutions
                </CardTitle>
                <CardDescription>Institutions involved in violations</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-[350px] flex items-center justify-center">
                    <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={incidentsByInstitution.slice(0, 6)}
                          cx="50%"
                          cy="50%"
                          innerRadius={70}
                          outerRadius={110}
                          paddingAngle={3}
                          dataKey="count"
                          nameKey="name"
                          label={({ name, count, percent }) => `${(percent * 100).toFixed(0)}%`}
                        >
                          {incidentsByInstitution.slice(0, 6).map((entry, index) => (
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
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                Incidents Over Time
              </CardTitle>
              <CardDescription>Trend of documented violations by month</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-[300px] flex items-center justify-center">
                  <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={incidentsByMonth}>
                      <defs>
                        <linearGradient id="colorIncidents" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(214, 100%, 40%)" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(214, 100%, 40%)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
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
                      <Area
                        type="monotone"
                        dataKey="incidents"
                        stroke="hsl(214, 100%, 40%)"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorIncidents)"
                        name="Incidents"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="provincial" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-primary" />
                  Incidents by Province
                </CardTitle>
                <CardDescription>Geographic distribution of human rights violations</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-[400px] flex items-center justify-center">
                    <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={incidentsByProvince}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="name" className="text-xs" angle={-45} textAnchor="end" height={80} tick={{ fontSize: 10 }} />
                        <YAxis className="text-xs" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            borderColor: "hsl(var(--border))",
                            borderRadius: "0.5rem",
                          }}
                        />
                        <Bar dataKey="count" fill="hsl(145, 63%, 42%)" radius={[4, 4, 0, 0]} name="Incidents" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Province Rankings</CardTitle>
                <CardDescription>Top 10 provinces by incident count</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {incidentsByProvince.slice(0, 10).map((province, index) => (
                    <div key={province.name} className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-sm font-medium">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium truncate">{province.name}</span>
                          <Badge variant="secondary">{province.count}</Badge>
                        </div>
                        <div className="h-2 bg-muted rounded-full mt-1">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{
                              width: `${(province.count / (incidentsByProvince[0]?.count || 1)) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChartIcon className="h-5 w-5 text-primary" />
                  Provincial Distribution
                </CardTitle>
                <CardDescription>Percentage breakdown by province</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-[300px] flex items-center justify-center">
                    <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={incidentsByProvince.slice(0, 8)}
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          dataKey="count"
                          nameKey="name"
                          label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                        >
                          {incidentsByProvince.slice(0, 8).map((entry, index) => (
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
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="demographics" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Age Distribution
                </CardTitle>
                <CardDescription>Victim demographics by age group</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-[300px] flex items-center justify-center">
                    <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ageDistribution}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="range" className="text-xs" />
                        <YAxis className="text-xs" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            borderColor: "hsl(var(--border))",
                            borderRadius: "0.5rem",
                          }}
                        />
                        <Bar dataKey="count" fill="hsl(262, 52%, 47%)" radius={[4, 4, 0, 0]} name="Victims" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-primary" />
                  Province Distribution
                </CardTitle>
                <CardDescription>Distribution of victims by province</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-[300px] flex items-center justify-center">
                    <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={incidentsByProvince.slice(0, 8)}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="count"
                          nameKey="name"
                        >
                          {incidentsByProvince.slice(0, 8).map((entry, index) => (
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
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Demographics Summary</CardTitle>
              <CardDescription>Key statistics about victim demographics by age group</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-4">
                {incidentsByAge.map((age, index) => (
                  <div key={age.name} className="p-4 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span className="font-medium">{age.name}</span>
                    </div>
                    <div className="text-2xl font-bold">{age.count}</div>
                    <div className="text-sm text-muted-foreground">
                      {totalIncidents > 0 ? ((age.count / totalIncidents) * 100).toFixed(1) : 0}% of total
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="institutions" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  Incidents by Institution
                </CardTitle>
                <CardDescription>Involvement of institutions in documented violations</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-[400px] flex items-center justify-center">
                    <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={incidentsByInstitution} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis type="number" className="text-xs" />
                        <YAxis dataKey="name" type="category" width={200} className="text-xs" tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            borderColor: "hsl(var(--border))",
                            borderRadius: "0.5rem",
                          }}
                        />
                        <Bar dataKey="count" fill="hsl(36, 100%, 50%)" radius={[0, 4, 4, 0]} name="Incidents" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Institution Rankings</CardTitle>
                <CardDescription>Top institutions by incident count</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {incidentsByInstitution.slice(0, 10).map((inst, index) => (
                    <div key={inst.name} className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-orange-500/10 text-orange-600 text-sm font-medium">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium truncate">{inst.name}</span>
                          <Badge variant="secondary">{inst.count}</Badge>
                        </div>
                        <div className="h-2 bg-muted rounded-full mt-1">
                          <div
                            className="h-full bg-orange-500 rounded-full"
                            style={{
                              width: `${(inst.count / (incidentsByInstitution[0]?.count || 1)) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChartIcon className="h-5 w-5 text-primary" />
                  Institution Distribution
                </CardTitle>
                <CardDescription>Breakdown by institution type</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-[300px] flex items-center justify-center">
                    <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={incidentsByInstitution.slice(0, 6)}
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          dataKey="count"
                          nameKey="name"
                          label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                        >
                          {incidentsByInstitution.slice(0, 6).map((entry, index) => (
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
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
