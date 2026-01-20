import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import {
  Search,
  FileText,
  Upload,
  ArrowLeft,
  Clock,
  User,
  MapPin,
  Calendar,
  Scale,
  Building2,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Download,
  Eye,
  FolderInput,
  Loader2,
} from "lucide-react";
import { useUserRole } from "@/hooks/use-user-role";

interface ExtractedFields {
  victimName?: string;
  crimeType?: string;
  incidentDate?: string;
  province?: string;
  district?: string;
  institution?: string;
  age?: number;
  summary?: string;
  perpetrator?: string;
  confidence: number;
}

interface DocumentItem {
  id: string;
  file_name: string;
  original_name: string;
  extracted_fields: ExtractedFields;
  status: string;
  linked_incident_id: string | null;
  file_size: number;
  processing_notes: string;
  created_at: string;
  snippet?: string;
  rank?: number;
}

interface DocumentsResponse {
  documents: DocumentItem[];
  total: number;
  query?: string;
}

function DocumentCard({ document, onView }: { document: DocumentItem; onView: () => void }) {
  const fields = document.extracted_fields || {};
  const confidence = fields.confidence || 0;

  return (
    <Card className="hover-elevate cursor-pointer" onClick={onView}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <CardTitle className="text-base truncate" data-testid={`text-doc-name-${document.id}`}>
                {document.original_name}
              </CardTitle>
              <CardDescription className="text-xs">
                {new Date(document.created_at).toLocaleDateString()}
              </CardDescription>
            </div>
          </div>
          <Badge
            variant={confidence >= 70 ? "default" : confidence >= 40 ? "secondary" : "outline"}
            className="shrink-0"
          >
            {confidence}% match
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {fields.victimName && (
          <div className="flex items-center gap-2 text-sm">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{fields.victimName}</span>
          </div>
        )}
        {fields.crimeType && (
          <div className="flex items-center gap-2 text-sm">
            <Scale className="h-4 w-4 text-muted-foreground" />
            <Badge variant="outline" className="text-xs bg-destructive/10 text-destructive border-destructive/20">
              {fields.crimeType}
            </Badge>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {fields.province && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" />
              {fields.province}
            </div>
          )}
          {fields.institution && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Building2 className="h-3 w-3" />
              {fields.institution}
            </div>
          )}
          {fields.incidentDate && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              {fields.incidentDate}
            </div>
          )}
        </div>
        {document.snippet && (
          <p
            className="text-xs text-muted-foreground line-clamp-2"
            dangerouslySetInnerHTML={{ __html: document.snippet }}
          />
        )}
        {fields.summary && !document.snippet && (
          <p className="text-xs text-muted-foreground line-clamp-2">{fields.summary}</p>
        )}
      </CardContent>
    </Card>
  );
}

function DocumentDetail({ document }: { document: DocumentItem }) {
  const fields = document.extracted_fields || {};

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
          <FileText className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold">{document.original_name}</h3>
          <p className="text-sm text-muted-foreground">
            Uploaded {new Date(document.created_at).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant={fields.confidence >= 70 ? "default" : fields.confidence >= 40 ? "secondary" : "outline"}>
          {fields.confidence || 0}% extraction confidence
        </Badge>
        <Badge variant="outline">{document.status}</Badge>
        {document.file_size && (
          <span className="text-xs text-muted-foreground">
            {(document.file_size / 1024).toFixed(1)} KB
          </span>
        )}
      </div>

      <Separator />

      <div className="space-y-4">
        <h4 className="font-medium flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-accent" />
          Extracted Fields
        </h4>
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.victimName && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Victim Name</p>
              <p className="text-sm font-medium">{fields.victimName}</p>
            </div>
          )}
          {fields.crimeType && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Crime Type</p>
              <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">
                {fields.crimeType}
              </Badge>
            </div>
          )}
          {fields.incidentDate && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Incident Date</p>
              <p className="text-sm">{fields.incidentDate}</p>
            </div>
          )}
          {fields.province && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Province</p>
              <p className="text-sm">{fields.province}</p>
            </div>
          )}
          {fields.district && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">District</p>
              <p className="text-sm">{fields.district}</p>
            </div>
          )}
          {fields.institution && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Institution</p>
              <p className="text-sm">{fields.institution}</p>
            </div>
          )}
          {fields.age && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Age</p>
              <p className="text-sm">{fields.age}</p>
            </div>
          )}
          {fields.perpetrator && (
            <div className="space-y-1 sm:col-span-2">
              <p className="text-xs text-muted-foreground">Perpetrator</p>
              <p className="text-sm">{fields.perpetrator}</p>
            </div>
          )}
        </div>
      </div>

      {fields.summary && (
        <>
          <Separator />
          <div className="space-y-2">
            <h4 className="font-medium">Summary</h4>
            <p className="text-sm text-muted-foreground">{fields.summary}</p>
          </div>
        </>
      )}

      {document.processing_notes && (
        <>
          <Separator />
          <div className="space-y-2">
            <h4 className="font-medium text-xs text-muted-foreground">Processing Notes</h4>
            <p className="text-xs">{document.processing_notes}</p>
          </div>
        </>
      )}
    </div>
  );
}

export default function Documents() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { role } = useUserRole();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [selectedDocument, setSelectedDocument] = useState<DocumentItem | null>(null);

  const canUpload = role === 'admin' || role === 'data_entry' || role === 'supervisory';

  const { data: allDocs, isLoading: docsLoading, refetch: refetchDocs } = useQuery<DocumentsResponse>({
    queryKey: ["/api/documents"],
    enabled: !activeSearch,
  });

  const { data: searchResults, isLoading: searchLoading, refetch: refetchSearch } = useQuery<DocumentsResponse>({
    queryKey: [`/api/documents/search?q=${encodeURIComponent(activeSearch)}`],
    enabled: !!activeSearch,
  });

  const ingestMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/ingest-documents", { directory: "attached_assets/document_files" });
      return res.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Documents Ingested",
        description: data.message,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Ingestion Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length >= 2) {
      setActiveSearch(searchQuery.trim());
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setActiveSearch("");
  };

  const documents = activeSearch ? searchResults?.documents : allDocs?.documents;
  const total = activeSearch ? searchResults?.total : allDocs?.total;
  const isLoading = activeSearch ? searchLoading : docsLoading;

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
            <FileText className="h-7 w-7" />
            DOCUMENT LIBRARY
          </h1>
          <p className="text-muted-foreground">
            Search and browse case documents with full-text search
          </p>
        </div>
        <div className="flex gap-2">
          {role === 'admin' && (
            <Button
              variant="outline"
              onClick={() => ingestMutation.mutate()}
              disabled={ingestMutation.isPending}
              data-testid="button-ingest"
            >
              {ingestMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FolderInput className="mr-2 h-4 w-4" />
              )}
              Ingest Documents
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => activeSearch ? refetchSearch() : refetchDocs()}
            data-testid="button-refresh"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Search className="h-5 w-5" />
            Search Documents
          </CardTitle>
          <CardDescription>
            Full-text search across all case documents. Search by names, locations, dates, or any text.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search documents... (e.g., 'disappearance Kathmandu 2005')"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search"
              />
            </div>
            <Button type="submit" disabled={searchQuery.trim().length < 2} data-testid="button-search">
              Search
            </Button>
            {activeSearch && (
              <Button type="button" variant="ghost" onClick={clearSearch} data-testid="button-clear">
                Clear
              </Button>
            )}
          </form>
          {activeSearch && (
            <div className="mt-3 flex items-center gap-2">
              <Badge variant="secondary">
                Searching: "{activeSearch}"
              </Badge>
              <span className="text-sm text-muted-foreground">
                Found {total || 0} results
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {!documents?.length && !isLoading && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>No Documents Found</AlertTitle>
          <AlertDescription>
            {activeSearch
              ? `No documents match your search for "${activeSearch}". Try different keywords.`
              : "No documents have been uploaded yet. Use 'Ingest Documents' to import case files."}
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-3">
                <div className="flex items-start gap-3">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {documents?.map((doc) => (
            <Dialog key={doc.id}>
              <DialogTrigger asChild>
                <div>
                  <DocumentCard document={doc} onView={() => setSelectedDocument(doc)} />
                </div>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh]">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Document Details
                  </DialogTitle>
                  <DialogDescription>
                    Extracted information and metadata
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh] pr-4">
                  <DocumentDetail document={doc} />
                </ScrollArea>
              </DialogContent>
            </Dialog>
          ))}
        </div>
      )}

      {total && total > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {documents?.length || 0} of {total} documents
          </p>
        </div>
      )}
    </div>
  );
}
