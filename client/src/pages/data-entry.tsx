import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Loader2, Save, ArrowLeft, FileEdit, CheckCircle, Upload, 
  FileSpreadsheet, AlertCircle, Calendar, User, MapPin, Building2,
  Scale, FileText
} from "lucide-react";

interface LookupItem {
  id: number;
  name: string;
}

const incidentFormSchema = z.object({
  serialNumber: z.string().min(1, "Serial number is required"),
  victimName: z.string().min(1, "Victim name is required"),
  victimAge: z.coerce.number().min(0, "Age must be positive").optional().nullable(),
  victimGender: z.string().optional(),
  crimeTypeId: z.coerce.number().min(1, "Crime type is required"),
  incidentDate: z.string().optional(),
  provinceId: z.coerce.number().min(1, "Region/State is required"),
  districtId: z.coerce.number().optional().nullable(),
  institutionId: z.coerce.number().optional().nullable(),
  perpetratorName: z.string().optional(),
  perpetratorPosition: z.string().optional(),
  summary: z.string().optional(),
  status: z.enum(["pending", "approved", "rejected"]).default("pending"),
});

type IncidentFormValues = z.infer<typeof incidentFormSchema>;

interface UploadResult {
  inserted: number;
  skipped: number;
  errors: string[];
}

export default function DataEntry() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [activeTab, setActiveTab] = useState("manual");
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: crimeTypes = [], isLoading: crimeTypesLoading } = useQuery<LookupItem[]>({
    queryKey: ["/api/lookups/crime-types"],
  });

  const { data: provinces = [], isLoading: provincesLoading } = useQuery<LookupItem[]>({
    queryKey: ["/api/lookups/provinces"],
  });

  const { data: districts = [] } = useQuery<LookupItem[]>({
    queryKey: ["/api/lookups/districts"],
  });

  const { data: institutions = [] } = useQuery<LookupItem[]>({
    queryKey: ["/api/lookups/institutions"],
  });

  const form = useForm<IncidentFormValues>({
    resolver: zodResolver(incidentFormSchema),
    defaultValues: {
      serialNumber: "",
      victimName: "",
      victimAge: null,
      victimGender: "",
      crimeTypeId: 0,
      incidentDate: "",
      provinceId: 0,
      districtId: null,
      institutionId: null,
      perpetratorName: "",
      perpetratorPosition: "",
      summary: "",
      status: "pending",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: IncidentFormValues) => {
      return apiRequest("POST", "/api/incidents", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/incidents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setIsSubmitted(true);
      toast({
        title: "Success",
        description: "Incident report created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create incident report",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: IncidentFormValues) => {
    createMutation.mutate(data);
  };

  const handleNewEntry = () => {
    form.reset();
    setIsSubmitted(false);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/incidents/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      const result = await response.json();
      setUploadResult(result);
      queryClient.invalidateQueries({ queryKey: ["/api/incidents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      
      toast({
        title: "Upload Complete",
        description: `${result.inserted} records imported, ${result.skipped} skipped`,
      });
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: "Could not process the Excel file. Please check the format.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  if (isSubmitted) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h2 className="font-display text-2xl tracking-wide mb-2">REPORT CREATED SUCCESSFULLY</h2>
              <p className="text-muted-foreground mb-6">
                The incident report has been saved and is pending review.
              </p>
              <div className="flex gap-4 justify-center">
                <Button onClick={handleNewEntry} data-testid="button-new-entry">
                  <FileEdit className="mr-2 h-4 w-4" />
                  Create Another Report
                </Button>
                <Button variant="outline" onClick={() => navigate("/records")} data-testid="button-view-records">
                  View All Records
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="mb-4"
          data-testid="button-back"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
        <h1 className="font-display text-3xl tracking-wide">INCIDENT DATA ENTRY</h1>
        <p className="text-muted-foreground">
          Record human rights violation incidents with validated fields to ensure data quality.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="manual" data-testid="tab-manual">
            <FileEdit className="mr-2 h-4 w-4" />
            Manual Entry
          </TabsTrigger>
          <TabsTrigger value="bulk" data-testid="tab-bulk">
            <Upload className="mr-2 h-4 w-4" />
            Bulk Upload
          </TabsTrigger>
        </TabsList>

        <TabsContent value="manual" className="space-y-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5 text-primary" />
                    Victim Information
                  </CardTitle>
                  <CardDescription>Details about the victim of the incident</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <FormField
                    control={form.control}
                    name="serialNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Serial Number *</FormLabel>
                        <FormControl>
                          <Input placeholder="SN-001" {...field} data-testid="input-serial-number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="victimName"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Victim Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="Full name" {...field} data-testid="input-victim-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="victimAge"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Age</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="Age" 
                            {...field} 
                            value={field.value ?? ""} 
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                            data-testid="input-victim-age" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="victimGender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gender</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger data-testid="select-gender">
                              <SelectValue placeholder="Select gender" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Male">Male</SelectItem>
                            <SelectItem value="Female">Female</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                            <SelectItem value="Unknown">Unknown</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Scale className="h-5 w-5 text-primary" />
                    Incident Details
                  </CardTitle>
                  <CardDescription>Classify the type and date of the incident</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="crimeTypeId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Crime Type *</FormLabel>
                        <Select 
                          onValueChange={(val) => field.onChange(parseInt(val))} 
                          value={field.value?.toString() || ""}
                          disabled={crimeTypesLoading}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-crime-type">
                              <SelectValue placeholder="Select crime type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {crimeTypes.map((crime) => (
                              <SelectItem key={crime.id} value={crime.id.toString()}>
                                {crime.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="incidentDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Incident Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} data-testid="input-incident-date" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-primary" />
                    Location Information
                  </CardTitle>
                  <CardDescription>
                    Where the incident occurred
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="provinceId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Region/State *</FormLabel>
                        <Select 
                          onValueChange={(val) => field.onChange(parseInt(val))} 
                          value={field.value?.toString() || ""}
                          disabled={provincesLoading}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-province">
                              <SelectValue placeholder="Select region or state" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {provinces.map((province) => (
                              <SelectItem key={province.id} value={province.id.toString()}>
                                {province.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="districtId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>City/District</FormLabel>
                        <Select 
                          onValueChange={(val) => field.onChange(val ? parseInt(val) : null)} 
                          value={field.value?.toString() || ""}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-district">
                              <SelectValue placeholder="Select city or district" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {districts.map((district) => (
                              <SelectItem key={district.id} value={district.id.toString()}>
                                {district.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-primary" />
                    Perpetrator & Institution
                  </CardTitle>
                  <CardDescription>Information about the perpetrator and involved institution</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="institutionId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Institution</FormLabel>
                        <Select 
                          onValueChange={(val) => field.onChange(val ? parseInt(val) : null)} 
                          value={field.value?.toString() || ""}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-institution">
                              <SelectValue placeholder="Select institution" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {institutions.map((inst) => (
                              <SelectItem key={inst.id} value={inst.id.toString()}>
                                {inst.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="perpetratorName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Perpetrator Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Name of perpetrator" {...field} data-testid="input-perpetrator-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="perpetratorPosition"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Perpetrator Position/Role</FormLabel>
                        <FormControl>
                          <Input placeholder="Position or role within institution" {...field} data-testid="input-perpetrator-position" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    Summary
                  </CardTitle>
                  <CardDescription>Detailed description of the incident</CardDescription>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="summary"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Incident Summary</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Provide a detailed description of the incident, including circumstances, witnesses, and any relevant details..."
                            className="min-h-[150px]"
                            {...field}
                            data-testid="textarea-summary"
                          />
                        </FormControl>
                        <FormDescription>
                          Include all relevant details about the incident for documentation purposes
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <div className="flex gap-4 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => form.reset()}
                  data-testid="button-reset"
                >
                  Reset
                </Button>
                <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit">
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Report
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </TabsContent>

        <TabsContent value="bulk" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-primary" />
                Bulk Excel Upload
              </CardTitle>
              <CardDescription>
                Upload an Excel file (.xlsx) to import multiple incident records at once
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center">
                <FileSpreadsheet className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">Upload Excel File</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Drag and drop or click to select an Excel file
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="excel-upload"
                  data-testid="input-file-upload"
                />
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  data-testid="button-upload"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Select File
                    </>
                  )}
                </Button>
              </div>

              <div className="bg-muted/50 rounded-lg p-4">
                <h4 className="font-medium mb-2">Expected Columns:</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                  <Badge variant="secondary">SN</Badge>
                  <Badge variant="secondary">Victim Name</Badge>
                  <Badge variant="secondary">Age</Badge>
                  <Badge variant="secondary">Gender</Badge>
                  <Badge variant="secondary">Crime</Badge>
                  <Badge variant="secondary">Date</Badge>
                  <Badge variant="secondary">Region/State</Badge>
                  <Badge variant="secondary">City/District</Badge>
                  <Badge variant="secondary">Institution</Badge>
                  <Badge variant="secondary">Perpetrator</Badge>
                  <Badge variant="secondary">Position</Badge>
                  <Badge variant="secondary">Summary</Badge>
                </div>
              </div>

              {uploadResult && (
                <Alert className={uploadResult.errors.length > 0 ? "border-yellow-500" : "border-green-500"}>
                  {uploadResult.errors.length > 0 ? (
                    <AlertCircle className="h-4 w-4 text-yellow-500" />
                  ) : (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  )}
                  <AlertTitle>Upload Results</AlertTitle>
                  <AlertDescription>
                    <div className="mt-2 space-y-2">
                      <div className="flex gap-4">
                        <span className="text-green-600 font-medium">{uploadResult.inserted} imported</span>
                        <span className="text-muted-foreground">{uploadResult.skipped} skipped</span>
                      </div>
                      {uploadResult.errors.length > 0 && (
                        <div className="mt-2">
                          <p className="text-sm font-medium text-yellow-600">Errors:</p>
                          <ul className="text-sm text-muted-foreground list-disc list-inside">
                            {uploadResult.errors.slice(0, 5).map((error, i) => (
                              <li key={i}>{error}</li>
                            ))}
                            {uploadResult.errors.length > 5 && (
                              <li>...and {uploadResult.errors.length - 5} more errors</li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
