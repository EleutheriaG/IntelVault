import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUserRole } from "@/hooks/use-user-role";
import { canEdit } from "@/lib/role-utils";
import {
  Search,
  Plus,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Calendar,
  User,
  Building2,
  FileText,
  AlertTriangle,
} from "lucide-react";
import type { IncidentReport } from "@shared/schema";

interface LookupItem {
  id: number;
  name: string;
}

function TableSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex gap-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
        </div>
      ))}
    </div>
  );
}

export default function Records() {
  const { role } = useUserRole();
  const [search, setSearch] = useState("");
  const [crimeFilter, setCrimeFilter] = useState<string>("all");
  const [provinceFilter, setProvinceFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [selectedCase, setSelectedCase] = useState<IncidentReport | null>(null);
  const limit = 15;

  const userCanEdit = role ? canEdit(role) : false;

  // Fetch lookups
  const { data: crimeTypes = [] } = useQuery<LookupItem[]>({
    queryKey: ["/api/lookups/crime-types"],
  });

  const { data: provinces = [] } = useQuery<LookupItem[]>({
    queryKey: ["/api/lookups/provinces"],
  });

  // Build query string for API
  const buildQueryString = () => {
    const params = new URLSearchParams();
    params.set("page", page.toString());
    params.set("limit", limit.toString());
    if (search) params.set("search", search);
    if (crimeFilter && crimeFilter !== "all") params.set("crime", crimeFilter);
    if (provinceFilter && provinceFilter !== "all") params.set("province", provinceFilter);
    return params.toString();
  };

  const { data, isLoading, error } = useQuery<{
    incidents: IncidentReport[];
    total: number;
    page: number;
    totalPages: number;
  }>({
    queryKey: ["/api/incidents", { page, limit, search, crime: crimeFilter, province: provinceFilter }],
    queryFn: async () => {
      const res = await fetch(`/api/incidents?${buildQueryString()}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch cases");
      return res.json();
    },
  });

  const incidents = data?.incidents || [];
  const totalPages = data?.totalPages || 1;
  const totalCases = data?.total || 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl tracking-wide">CASES</h1>
          <p className="text-muted-foreground">
            Browse and search all documented human rights violation cases
          </p>
        </div>
        {userCanEdit && (
          <Button asChild data-testid="button-new-case">
            <Link href="/data-entry">
              <Plus className="mr-2 h-4 w-4" />
              New Case
            </Link>
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by victim name, perpetrator, or summary..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
                data-testid="input-search-cases"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={crimeFilter} onValueChange={(v) => { setCrimeFilter(v); setPage(1); }}>
                <SelectTrigger className="w-[180px]" data-testid="select-crime-filter">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Crime Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Crime Types</SelectItem>
                  {crimeTypes.map((ct) => (
                    <SelectItem key={ct.id} value={ct.name}>{ct.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={provinceFilter} onValueChange={(v) => { setProvinceFilter(v); setPage(1); }}>
                <SelectTrigger className="w-[180px]" data-testid="select-province-filter">
                  <MapPin className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Province/Region" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Provinces</SelectItem>
                  {provinces.map((p) => (
                    <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>
                  ))}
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
              <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-destructive" />
              Failed to load cases. Please try again.
            </div>
          ) : incidents.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
                <Search className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="font-medium mb-1">No cases found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {search || crimeFilter !== "all" || provinceFilter !== "all"
                  ? "Try adjusting your search or filters"
                  : "No cases have been documented yet"}
              </p>
              {userCanEdit && (
                <Button asChild>
                  <Link href="/data-entry">
                    <Plus className="mr-2 h-4 w-4" />
                    Add New Case
                  </Link>
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[60px]">Case #</TableHead>
                      <TableHead>Victim</TableHead>
                      <TableHead>Crime Type</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Institution</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="w-[80px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {incidents.map((incident) => (
                      <TableRow 
                        key={incident.id} 
                        data-testid={`row-case-${incident.id}`}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => setSelectedCase(incident)}
                      >
                        <TableCell className="font-mono text-sm">
                          {incident.sn || incident.id}
                        </TableCell>
                        <TableCell className="font-medium">
                          {incident.victimName || "Unknown"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">
                            {incident.crime || "-"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-muted-foreground" />
                            {[incident.district, incident.province].filter(Boolean).join(", ") || "-"}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {incident.institution || "-"}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {incident.incidentDate
                            ? new Date(incident.incidentDate).toLocaleDateString()
                            : "-"}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCase(incident);
                            }}
                            data-testid={`button-view-${incident.id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="flex items-center justify-between mt-4">
                <p className="text-sm text-muted-foreground">
                  Showing {incidents.length} of {totalCases} cases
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

      {/* Case Detail Modal */}
      <Dialog open={!!selectedCase} onOpenChange={() => setSelectedCase(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Case #{selectedCase?.sn || selectedCase?.id}
            </DialogTitle>
            <DialogDescription>
              Detailed case information
            </DialogDescription>
          </DialogHeader>
          {selectedCase && (
            <div className="space-y-4 mt-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Victim Name</p>
                  <p className="font-medium flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" />
                    {selectedCase.victimName || "Unknown"}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Age</p>
                  <p className="font-medium">{selectedCase.age || "Unknown"}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Crime Type</p>
                  <Badge variant="outline" className="bg-destructive/10 text-destructive">
                    {selectedCase.crime || "-"}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Incident Date</p>
                  <p className="font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    {selectedCase.incidentDate
                      ? new Date(selectedCase.incidentDate).toLocaleDateString()
                      : "-"}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Location</p>
                  <p className="font-medium flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    {[selectedCase.district, selectedCase.province].filter(Boolean).join(", ") || "-"}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Institution</p>
                  <p className="font-medium flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-primary" />
                    {selectedCase.institution || "-"}
                  </p>
                </div>
              </div>
              
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Perpetrator</p>
                <p className="font-medium">{selectedCase.perpetrator || "Unknown"}</p>
              </div>
              
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Summary</p>
                <div className="p-3 rounded-lg bg-muted/50 text-sm leading-relaxed">
                  {selectedCase.summary || "No summary available."}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
