import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Database,
  HelpCircle,
  LogIn,
  Loader2,
  AlertCircle,
  Lock,
  User,
  KeyRound,
} from "lucide-react";
import { useEffect, useState, useCallback, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";

function useLocalTime() {
  const [time, setTime] = useState(() => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(new Date());
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).format(new Date()));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return time;
}

function ParticleBackground() {
  useEffect(() => {
    const canvas = document.getElementById('particle-canvas') as HTMLCanvasElement;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      opacity: number;
    }> = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const createParticles = () => {
      particles = [];
      const count = Math.floor((canvas.width * canvas.height) / 15000);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.2,
          vy: (Math.random() - 0.5) * 0.2,
          size: Math.random() * 1.5 + 0.5,
          opacity: Math.random() * 0.3 + 0.1,
        });
      }
    };

    const animate = () => {
      if (document.hidden) {
        animationId = requestAnimationFrame(animate);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
        ctx.fill();
      });

      animationId = requestAnimationFrame(animate);
    };

    resize();
    createParticles();
    animate();

    window.addEventListener('resize', () => {
      resize();
      createParticles();
    });

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      id="particle-canvas"
      className="fixed inset-0 pointer-events-none z-0"
    />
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
  const [isExpanded, setIsExpanded] = useState(false);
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

  // Countdown timer for lockout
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
      // Clear any error state
      setLoginError(null);
      setLockCountdown(0);
      // Invalidate auth query to refetch user state
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error: LoginError & { status?: number }) => {
      setLoginError(error);
      
      // If locked, start countdown timer
      if (error.locked && error.remainingTimeSeconds) {
        setLockCountdown(error.remainingTimeSeconds);
      }
      
      // Show toast for locked accounts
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
    // Don't submit if locked
    if (lockCountdown > 0) return;
    if (username.trim() && password.trim()) {
      loginMutation.mutate({ username: username.trim(), password: password.trim() });
    }
  }, [username, password, loginMutation, lockCountdown]);

  // Format countdown time as MM:SS
  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isLocked = lockCountdown > 0;

  const handleSignInClick = () => {
    if (!isExpanded) {
      setIsExpanded(true);
    }
  };

  return (
    <div className="min-h-screen text-foreground flex flex-col" style={{ background: 'linear-gradient(135deg, hsl(222, 47%, 8%) 0%, hsl(222, 47%, 4%) 50%, hsl(217, 33%, 10%) 100%)' }}>
      <ParticleBackground />

      <header className="fixed top-0 left-0 right-0 z-50 bg-background/60 backdrop-blur-md border-b border-white/5">
        <div className="container flex h-14 items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20 border border-primary/30">
              <Database className="h-4 w-4 text-primary" />
            </div>
            <span 
              className="text-sm uppercase tracking-[0.2em] text-foreground/90 font-medium"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              LRP Data Vault
            </span>
          </div>
          <div className="text-xs uppercase tracking-wider text-foreground/60 font-mono">
            {localTime}
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center relative z-10 pt-14 pb-16">
        <div className="w-full max-w-sm px-6">
          <div 
            className={`transition-all duration-500 ease-out ${
              isExpanded ? 'opacity-100' : 'opacity-100'
            }`}
          >
            {!isExpanded ? (
              <div className="text-center space-y-8">
                <div className="space-y-4">
                  <div className="flex justify-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/20 border border-primary/30 shadow-lg shadow-primary/20">
                      <Database className="h-10 w-10 text-primary" />
                    </div>
                  </div>
                  <h1 
                    className="text-4xl uppercase tracking-[0.15em] text-foreground"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    LRP Data Vault
                  </h1>
                  <p className="text-sm text-foreground/60 max-w-xs mx-auto leading-relaxed">
                    Secure enterprise data management for human rights documentation
                  </p>
                </div>
                <Button
                  size="lg"
                  onClick={handleSignInClick}
                  data-testid="button-signin-expand"
                  className="uppercase tracking-[0.2em] text-sm font-medium px-12 py-6 h-auto shadow-lg shadow-primary/30"
                >
                  <LogIn className="mr-2 h-4 w-4" />
                  Sign In
                </Button>
              </div>
            ) : (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="bg-card/50 backdrop-blur-md border border-border/50 rounded-md p-6">
                  <div className="text-center mb-6">
                    <h2 
                      className="text-xl uppercase tracking-[0.15em] font-light mb-2"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Sign In
                    </h2>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">
                      Enter your credentials
                    </p>
                  </div>
                  
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label 
                        htmlFor="username" 
                        className="text-xs uppercase tracking-wider text-muted-foreground"
                      >
                        Username / Code
                      </Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="username"
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="Enter username or code"
                          data-testid="input-username"
                          className="bg-background/50 border-border/50 pl-10"
                          autoFocus
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label 
                        htmlFor="password" 
                        className="text-xs uppercase tracking-wider text-muted-foreground"
                      >
                        Password
                      </Label>
                      <div className="relative">
                        <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="password"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter password"
                          data-testid="input-password"
                          className="bg-background/50 border-border/50 pl-10"
                        />
                      </div>
                    </div>

                    {/* Error Message Display */}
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
                      className="w-full uppercase tracking-[0.15em] text-sm font-medium"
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
                          Authenticate
                        </>
                      )}
                    </Button>
                  </form>

                  <div className="mt-4 text-center">
                    <button
                      type="button"
                      onClick={() => setIsExpanded(false)}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors uppercase tracking-wider"
                      data-testid="button-cancel"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 z-10 py-4 bg-background/80 backdrop-blur-sm">
        <div className="container px-6">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground tracking-wide">
              &trade; {new Date().getFullYear()} EG Inc. All rights reserved.
            </p>
            <button
              type="button"
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors uppercase tracking-wider"
              data-testid="button-help"
            >
              <HelpCircle className="h-3 w-3" />
              Help
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
