import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Database,
  ArrowRight,
  HelpCircle,
} from "lucide-react";
import { useEffect } from "react";

function AnimatedBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-background" />
      <svg className="absolute inset-0 w-full h-full opacity-[0.03]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path d="M 80 0 L 0 0 0 80" fill="none" stroke="currentColor" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-gradient-radial from-white/[0.02] via-transparent to-transparent rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-white/[0.01] to-transparent" />
    </div>
  );
}

export default function LandingPage() {
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AnimatedBackground />

      <header className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/90 backdrop-blur-md">
        <div className="container flex h-14 items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <Database className="h-5 w-5 text-foreground" />
            <span 
              className="text-xl tracking-[0.2em] font-light uppercase"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              LRP DATA VAULT
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" asChild data-testid="button-help">
              <a href="#help" className="text-xs uppercase tracking-wider font-medium">
                <HelpCircle className="h-4 w-4 mr-1.5" />
                Help
              </a>
            </Button>
            <ThemeToggle />
            <Button size="sm" asChild data-testid="button-login">
              <a href="/api/login" className="text-xs uppercase tracking-wider font-medium">
                Sign In
                <ArrowRight className="ml-1.5 h-3 w-3" />
              </a>
            </Button>
          </div>
        </div>
      </header>

      <main className="relative min-h-screen flex items-center justify-center">
        <div className="container px-6 relative z-10">
          <div className="mx-auto max-w-4xl text-center">
            <h1 
              className="text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-normal tracking-[0.15em] uppercase mb-6"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              LRP DATA VAULT
            </h1>
            
            <div className="w-full max-w-xl mx-auto h-px bg-gradient-to-r from-transparent via-foreground/30 to-transparent mb-6" />
            
            <p 
              className="text-sm sm:text-base uppercase tracking-[0.3em] text-muted-foreground font-light"
            >
              Secure Enterprise Data Management
            </p>

            <div className="mt-16">
              <Button 
                size="lg" 
                asChild 
                data-testid="button-get-started"
                className="uppercase tracking-[0.2em] text-sm font-medium px-8"
              >
                <a href="/api/login">
                  Sign In
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </div>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 z-10 border-t border-border/30 py-4 bg-background/80 backdrop-blur-sm">
        <div className="container px-6">
          <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
            <div className="flex items-center gap-2">
              <Database className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs uppercase tracking-[0.15em] text-muted-foreground font-light">
                LRP Data Vault
              </span>
            </div>
            <p className="text-xs text-muted-foreground tracking-wide">
              &trade; {new Date().getFullYear()} EG Inc. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
