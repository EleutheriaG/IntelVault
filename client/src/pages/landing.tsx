import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Shield,
  HelpCircle,
  LogIn,
  Loader2,
  AlertCircle,
  Lock,
  User,
  KeyRound,
  ChevronRight,
  Database,
  FileText,
  Users,
  BarChart3,
} from "lucide-react";
import { useEffect, useState, useCallback, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";

function useLocalTime() {
  const [time, setTime] = useState(() => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(new Date()));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return time;
}

function AnimatedGrid() {
  return (
    <div className="absolute inset-0 overflow-hidden opacity-20">
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: `
            linear-gradient(rgba(59, 130, 246, 0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(59, 130, 246, 0.3) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
          animation: 'gridMove 20s linear infinite',
        }}
      />
      <style>{`
        @keyframes gridMove {
          0% { transform: translate(0, 0); }
          100% { transform: translate(60px, 60px); }
        }
      `}</style>
    </div>
  );
}

function GlowOrbs() {
  return (
    <>
      <div 
        className="absolute top-1/4 -left-32 w-96 h-96 rounded-full blur-3xl opacity-30"
        style={{ background: 'radial-gradient(circle, hsl(217, 91%, 60%) 0%, transparent 70%)' }}
      />
      <div 
        className="absolute bottom-1/4 -right-32 w-80 h-80 rounded-full blur-3xl opacity-20"
        style={{ background: 'radial-gradient(circle, hsl(280, 80%, 60%) 0%, transparent 70%)' }}
      />
      <div 
        className="absolute top-3/4 left-1/4 w-64 h-64 rounded-full blur-3xl opacity-15"
        style={{ background: 'radial-gradient(circle, hsl(340, 80%, 55%) 0%, transparent 70%)' }}
      />
    </>
  );
}

function FeatureCard({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description: string }) {
  return (
    <div className="flex items-start gap-4 p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm hover:bg-white/10 transition-all duration-300">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/20 border border-primary/30">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <div>
        <h3 className="font-medium text-foreground/90 text-sm">{title}</h3>
        <p className="text-xs text-foreground/50 mt-1">{description}</p>
      </div>
    </div>
  );
}

interface LoginError {
  message: string;
  locked?: boolean;
  lockUntil?: string;
  remainingTimeSeconds?: number;
  attemptsRemaining?: number;
}

export default function LandingPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<LoginError | null>(null);
  const [lockCountdown, setLockCountdown] = useState<number>(0);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { toast } = useToast();
  const localTime = useLocalTime();

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  useEffect(() => {
    if (lockCountdown > 0) {
      countdownRef.current = setInterval(() => {
        setLockCountdown((prev) => {
          if (prev <= 1) {
            setLoginError(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
      }
    };
  }, [lockCountdown > 0]);

  const loginMutation = useMutation({
    mutationFn: async (credentials: { username: string; password: string }) => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
        credentials: "include",
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw { ...data, status: res.status };
      }
      
      return data;
    },
    onSuccess: () => {
      setLoginError(null);
      setLockCountdown(0);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error: LoginError & { status?: number }) => {
      setLoginError(error);
      
      if (error.locked && error.remainingTimeSeconds) {
        setLockCountdown(error.remainingTimeSeconds);
      }
      
      if (error.locked) {
        toast({
          title: "Account Locked",
          description: error.message,
          variant: "destructive",
        });
      }
    },
  });

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (lockCountdown > 0) return;
    if (username.trim() && password.trim()) {
      loginMutation.mutate({ username: username.trim(), password: password.trim() });
    }
  }, [username, password, loginMutation, lockCountdown]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isLocked = lockCountdown > 0;

  return (
    <div 
      className="min-h-screen text-foreground flex"
      style={{ background: 'linear-gradient(135deg, hsl(222, 47%, 6%) 0%, hsl(222, 47%, 4%) 50%, hsl(230, 40%, 8%) 100%)' }}
    >
      <GlowOrbs />
      <AnimatedGrid />

      {/* Left Panel - Branding & Features */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 relative z-10 flex-col justify-between p-12">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20 border border-primary/40 shadow-lg shadow-primary/20">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 
                className="text-xl uppercase tracking-[0.2em] text-foreground font-medium"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                LRP Data Vault
              </h1>
              <p className="text-xs text-foreground/40 uppercase tracking-widest">Enterprise System</p>
            </div>
          </div>
        </div>

        <div className="space-y-8 max-w-lg">
          <div className="space-y-4">
            <h2 
              className="text-4xl xl:text-5xl leading-tight"
              style={{ fontFamily: 'var(--font-display)', letterSpacing: '0.05em' }}
            >
              SECURE DATA
              <br />
              <span className="text-primary">MANAGEMENT</span>
            </h2>
            <p className="text-foreground/60 text-lg leading-relaxed">
              Enterprise-grade platform for human rights documentation, incident tracking, and secure data analysis.
            </p>
          </div>

          <div className="grid gap-3">
            <FeatureCard 
              icon={FileText} 
              title="Document Library" 
              description="Full-text search across thousands of case documents"
            />
            <FeatureCard 
              icon={Users} 
              title="Role-Based Access" 
              description="7 user types with granular permission controls"
            />
            <FeatureCard 
              icon={BarChart3} 
              title="Analytics Dashboard" 
              description="Real-time insights and violation tracking"
            />
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs text-foreground/40">
          <span className="uppercase tracking-widest">&copy; {new Date().getFullYear()} EG Inc.</span>
          <span className="w-px h-4 bg-foreground/20" />
          <span className="uppercase tracking-widest font-mono">{localTime}</span>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="w-full lg:w-1/2 xl:w-2/5 flex items-center justify-center p-6 lg:p-12 relative z-10">
        <div className="w-full max-w-md">
          {/* Mobile Header */}
          <div className="lg:hidden text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/20 border border-primary/40 shadow-lg shadow-primary/20">
                <Shield className="h-8 w-8 text-primary" />
              </div>
            </div>
            <h1 
              className="text-2xl uppercase tracking-[0.15em] text-foreground"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              LRP Data Vault
            </h1>
            <p className="text-xs text-foreground/50 mt-2 uppercase tracking-widest">Secure Access Portal</p>
          </div>

          {/* Login Card */}
          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-purple-500/20 to-pink-500/20 rounded-2xl blur-xl opacity-50" />
            <div className="relative bg-card/80 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl">
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 border border-primary/20 mb-4">
                  <Database className="h-6 w-6 text-primary" />
                </div>
                <h2 
                  className="text-2xl uppercase tracking-[0.1em]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Welcome Back
                </h2>
                <p className="text-sm text-muted-foreground mt-2">
                  Sign in to access your dashboard
                </p>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label 
                    htmlFor="username" 
                    className="text-xs uppercase tracking-wider text-foreground/70 font-medium"
                  >
                    Username
                  </Label>
                  <div className="relative group">
                    <div className="absolute left-0 top-0 bottom-0 w-12 flex items-center justify-center rounded-l-lg bg-muted/50 border-r border-border/50 group-focus-within:bg-primary/10 group-focus-within:border-primary/30 transition-colors">
                      <User className="h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    </div>
                    <Input
                      id="username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your username"
                      data-testid="input-username"
                      className="bg-background/50 border-border/50 pl-14 h-12 text-base focus:border-primary/50 focus:ring-primary/20"
                      autoFocus
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label 
                    htmlFor="password" 
                    className="text-xs uppercase tracking-wider text-foreground/70 font-medium"
                  >
                    Password
                  </Label>
                  <div className="relative group">
                    <div className="absolute left-0 top-0 bottom-0 w-12 flex items-center justify-center rounded-l-lg bg-muted/50 border-r border-border/50 group-focus-within:bg-primary/10 group-focus-within:border-primary/30 transition-colors">
                      <KeyRound className="h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    </div>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      data-testid="input-password"
                      className="bg-background/50 border-border/50 pl-14 h-12 text-base focus:border-primary/50 focus:ring-primary/20"
                    />
                  </div>
                </div>

                {loginError && (
                  <Alert 
                    variant="destructive" 
                    className="bg-destructive/10 border-destructive/30"
                    data-testid="alert-login-error"
                  >
                    {isLocked ? (
                      <Lock className="h-4 w-4" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
                    )}
                    <AlertDescription className="ml-2">
                      {isLocked ? (
                        <span>
                          {loginError.message}
                          <br />
                          <span className="font-mono text-sm">
                            Time remaining: {formatCountdown(lockCountdown)}
                          </span>
                        </span>
                      ) : (
                        loginError.message
                      )}
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full h-12 uppercase tracking-[0.15em] text-sm font-medium group"
                  disabled={loginMutation.isPending || !username.trim() || !password.trim() || isLocked}
                  data-testid="button-login-submit"
                >
                  {isLocked ? (
                    <>
                      <Lock className="mr-2 h-4 w-4" />
                      Locked ({formatCountdown(lockCountdown)})
                    </>
                  ) : loginMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Authenticating...
                    </>
                  ) : (
                    <>
                      <LogIn className="mr-2 h-4 w-4" />
                      Sign In
                      <ChevronRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-6 pt-6 border-t border-border/30">
                <button
                  type="button"
                  className="w-full flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors py-2"
                  data-testid="button-help"
                >
                  <HelpCircle className="h-4 w-4" />
                  <span>Need help signing in?</span>
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Footer */}
          <div className="lg:hidden mt-8 text-center">
            <p className="text-xs text-foreground/40 uppercase tracking-widest">
              &copy; {new Date().getFullYear()} EG Inc. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
