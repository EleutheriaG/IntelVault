import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Shield,
  Database,
  BarChart3,
  Lock,
  Users,
  FileCheck,
  ArrowRight,
  CheckCircle,
} from "lucide-react";

const features = [
  {
    icon: Shield,
    title: "Role-Based Access Control",
    description:
      "Granular permissions for internal teams and read-only access for external clients.",
  },
  {
    icon: Database,
    title: "Validated Data Entry",
    description:
      "Dropdown menus and validation controls to minimize errors and ensure data quality.",
  },
  {
    icon: BarChart3,
    title: "Integrated Analytics",
    description:
      "Tableau dashboard integration for powerful data visualization and insights.",
  },
  {
    icon: Lock,
    title: "Comprehensive Audit Trail",
    description:
      "Complete activity logging tracking all user actions with detailed metadata.",
  },
  {
    icon: Users,
    title: "Multi-User Support",
    description:
      "Support for data entry personnel, supervisors, analysts, IT staff, and clients.",
  },
  {
    icon: FileCheck,
    title: "Data Lifecycle Management",
    description:
      "Complete solution from data entry to approval, analysis, and archiving.",
  },
];

const trustIndicators = [
  "Enterprise-grade security",
  "SOC 2 compliant infrastructure",
  "Encrypted data at rest",
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Database className="h-5 w-5" />
            </div>
            <span className="font-semibold text-lg">LRP DataVault</span>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Button asChild data-testid="button-login">
              <a href="/api/login">
                Sign In
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>
      </header>
      <main>
        <section className="relative overflow-hidden py-24 sm:py-32">
          <div className="container px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
                <Shield className="h-4 w-4" />
                Enterprise Data Management
              </div>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                Secure Data Management for{" "}
                <span className="text-primary">Sensitive Information</span>
              </h1>
              <p className="mt-6 text-lg leading-8 text-muted-foreground">
                A comprehensive web-based system with role-based access control,
                validated data entry, activity logging, and integrated analytics.
                Built for organizations that prioritize security.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Button size="lg" asChild data-testid="button-get-started">
                  <a href="/api/login">
                    Get Started
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </a>
                </Button>
                <Button variant="outline" size="lg" data-testid="button-learn-more">
                  Learn More
                </Button>
              </div>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
                {trustIndicators.map((indicator, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <CheckCircle className="h-4 w-4 text-accent" />
                    {indicator}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 bg-muted/30">
          <div className="container px-6">
            <div className="mx-auto max-w-2xl text-center mb-16">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Built for Enterprise Security
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                Everything you need to manage sensitive data with confidence
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, index) => (
                <Card
                  key={index}
                  className="hover-elevate border bg-card"
                  data-testid={`card-feature-${index}`}
                >
                  <CardContent className="p-6">
                    <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <feature.icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="container px-6">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl mb-6">
                Role-Based Access for Every User
              </h2>
              <p className="text-lg text-muted-foreground mb-12">
                From data entry personnel to external clients, everyone gets the
                right level of access
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { role: "Admin", desc: "Full system control", color: "bg-destructive/10 text-destructive" },
                  { role: "Data Entry", desc: "Create & edit records", color: "bg-primary/10 text-primary" },
                  { role: "Supervisory", desc: "Review & approve", color: "bg-secondary/80 text-secondary-foreground" },
                  { role: "Analyst", desc: "View & analyze data", color: "bg-accent/10 text-accent" },
                  { role: "IT Assistant", desc: "System support", color: "bg-muted text-muted-foreground" },
                  { role: "Clients", desc: "Read-only access", color: "bg-chart-3/10 text-chart-3" },
                ].map((item, index) => (
                  <div
                    key={index}
                    className={`rounded-lg p-4 ${item.color} border`}
                    data-testid={`role-card-${index}`}
                  >
                    <div className="font-semibold">{item.role}</div>
                    <div className="text-sm opacity-80">{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 bg-primary text-primary-foreground">
          <div className="container px-6">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl mb-6">
                Ready to secure your data?
              </h2>
              <p className="text-lg opacity-90 mb-8">
                Start managing sensitive information with confidence today.
              </p>
              <Button
                size="lg"
                variant="secondary"
                asChild
                data-testid="button-cta-final"
              >
                <a href="/api/login">
                  Get Started Now
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t py-8">
        <div className="container px-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" />
              <span className="font-medium">DataVault</span>
            </div>
            <p className="text-sm text-muted-foreground">
              &copy; {new Date().getFullYear()} DataVault. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
