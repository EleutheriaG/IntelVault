import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Settings,
  Database,
  Shield,
  Bell,
  Link,
  Save,
  Info,
  ExternalLink,
  Key,
  Clock,
} from "lucide-react";

export default function SystemSettings() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="h-6 w-6" />
          System Settings
        </h1>
        <p className="text-muted-foreground">
          Configure system-wide settings and integrations
        </p>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList>
          <TabsTrigger value="general" data-testid="tab-general">General</TabsTrigger>
          <TabsTrigger value="security" data-testid="tab-security">Security</TabsTrigger>
          <TabsTrigger value="integrations" data-testid="tab-integrations">Integrations</TabsTrigger>
          <TabsTrigger value="notifications" data-testid="tab-notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Application Settings</CardTitle>
              <CardDescription>Basic configuration for your data management system</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="app-name">Application Name</Label>
                  <Input
                    id="app-name"
                    defaultValue="DataVault"
                    data-testid="input-app-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="org-name">Organization Name</Label>
                  <Input
                    id="org-name"
                    placeholder="Your Organization"
                    data-testid="input-org-name"
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Require approval for new entries</Label>
                    <p className="text-sm text-muted-foreground">
                      All new data entries must be approved by a supervisor
                    </p>
                  </div>
                  <Switch defaultChecked data-testid="switch-require-approval" />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Enable read-only access for clients</Label>
                    <p className="text-sm text-muted-foreground">
                      External clients can view but not modify data
                    </p>
                  </div>
                  <Switch defaultChecked data-testid="switch-readonly-clients" />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Enable activity logging</Label>
                    <p className="text-sm text-muted-foreground">
                      Track all user actions for audit purposes
                    </p>
                  </div>
                  <Switch defaultChecked data-testid="switch-activity-logging" />
                </div>
              </div>

              <div className="flex justify-end">
                <Button data-testid="button-save-general">
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Data Retention
              </CardTitle>
              <CardDescription>Configure how long data is retained in the system</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="log-retention">Activity Log Retention (days)</Label>
                  <Input
                    id="log-retention"
                    type="number"
                    defaultValue="90"
                    data-testid="input-log-retention"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="archive-days">Archive After (days)</Label>
                  <Input
                    id="archive-days"
                    type="number"
                    defaultValue="365"
                    data-testid="input-archive-days"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Security Settings
              </CardTitle>
              <CardDescription>Configure authentication and access controls</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Two-Factor Authentication</Label>
                    <p className="text-sm text-muted-foreground">
                      Require 2FA for all administrative users
                    </p>
                  </div>
                  <Switch data-testid="switch-2fa" />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>IP Allowlisting</Label>
                    <p className="text-sm text-muted-foreground">
                      Restrict access to specific IP addresses
                    </p>
                  </div>
                  <Switch data-testid="switch-ip-allowlist" />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Session Timeout</Label>
                    <p className="text-sm text-muted-foreground">
                      Automatically log out inactive users
                    </p>
                  </div>
                  <Switch defaultChecked data-testid="switch-session-timeout" />
                </div>
              </div>

              <Separator />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="session-duration" className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Session Duration (minutes)
                  </Label>
                  <Input
                    id="session-duration"
                    type="number"
                    defaultValue="30"
                    data-testid="input-session-duration"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="max-attempts">Max Login Attempts</Label>
                  <Input
                    id="max-attempts"
                    type="number"
                    defaultValue="5"
                    data-testid="input-max-attempts"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button data-testid="button-save-security">
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrations" className="space-y-6">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>External Integrations</AlertTitle>
            <AlertDescription>
              Connect third-party services to enhance your data management capabilities.
            </AlertDescription>
          </Alert>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Link className="h-5 w-5" />
                Tableau Integration
              </CardTitle>
              <CardDescription>
                Connect to Tableau for advanced data visualization
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="tableau-url">Tableau Embed URL</Label>
                <Input
                  id="tableau-url"
                  placeholder="https://public.tableau.com/views/your-dashboard"
                  data-testid="input-tableau-url"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tableau-token">Access Token</Label>
                <div className="flex gap-2">
                  <Input
                    id="tableau-token"
                    type="password"
                    placeholder="Your Tableau access token"
                    data-testid="input-tableau-token"
                  />
                  <Button variant="outline" size="icon">
                    <Key className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <Button variant="outline" data-testid="button-test-tableau">
                  Test Connection
                </Button>
                <Button data-testid="button-save-tableau">
                  <Save className="mr-2 h-4 w-4" />
                  Save
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>API Access</CardTitle>
              <CardDescription>
                Configure API access for external systems
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Enable API Access</Label>
                  <p className="text-sm text-muted-foreground">
                    Allow external applications to access data via API
                  </p>
                </div>
                <Switch data-testid="switch-api-access" />
              </div>
              <div className="pt-2">
                <Button variant="outline" data-testid="button-manage-api-keys">
                  <Key className="mr-2 h-4 w-4" />
                  Manage API Keys
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Email Notifications
              </CardTitle>
              <CardDescription>
                Configure email alerts for system events
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>New user registration</Label>
                  <p className="text-sm text-muted-foreground">
                    Notify admins when new users sign up
                  </p>
                </div>
                <Switch defaultChecked data-testid="switch-notify-new-user" />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Data entry requires approval</Label>
                  <p className="text-sm text-muted-foreground">
                    Notify supervisors of pending approvals
                  </p>
                </div>
                <Switch defaultChecked data-testid="switch-notify-approval" />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Failed login attempts</Label>
                  <p className="text-sm text-muted-foreground">
                    Alert on multiple failed login attempts
                  </p>
                </div>
                <Switch defaultChecked data-testid="switch-notify-failed-login" />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Weekly activity digest</Label>
                  <p className="text-sm text-muted-foreground">
                    Send weekly summary of system activity
                  </p>
                </div>
                <Switch data-testid="switch-notify-digest" />
              </div>

              <div className="flex justify-end pt-4">
                <Button data-testid="button-save-notifications">
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
