// Auth Rate Limiter - Tracks failed login attempts and enforces lockout
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30 * 60 * 1000; // 30 minutes in milliseconds

interface AttemptRecord {
  attempts: number;
  firstAttemptAt: number;
  lockUntil: number | null;
}

// In-memory storage for login attempts (keyed by username)
const attemptStore = new Map<string, AttemptRecord>();

/**
 * Check if a user can attempt to login
 * Returns: { allowed: true } or { allowed: false, lockUntil, remainingTime }
 */
export function canAttemptLogin(username: string): {
  allowed: boolean;
  lockUntil?: Date;
  remainingTimeSeconds?: number;
  attemptsRemaining?: number;
} {
  const key = username.toLowerCase();
  const record = attemptStore.get(key);
  
  if (!record) {
    return { allowed: true, attemptsRemaining: MAX_ATTEMPTS };
  }
  
  const now = Date.now();
  
  // Check if locked
  if (record.lockUntil && now < record.lockUntil) {
    const remainingTimeSeconds = Math.ceil((record.lockUntil - now) / 1000);
    return {
      allowed: false,
      lockUntil: new Date(record.lockUntil),
      remainingTimeSeconds,
    };
  }
  
  // If lock expired, reset the record
  if (record.lockUntil && now >= record.lockUntil) {
    attemptStore.delete(key);
    return { allowed: true, attemptsRemaining: MAX_ATTEMPTS };
  }
  
  // Check if attempts window expired (30 minutes from first attempt)
  if (now - record.firstAttemptAt > LOCKOUT_DURATION_MS) {
    attemptStore.delete(key);
    return { allowed: true, attemptsRemaining: MAX_ATTEMPTS };
  }
  
  return { 
    allowed: true, 
    attemptsRemaining: MAX_ATTEMPTS - record.attempts 
  };
}

/**
 * Record a failed login attempt
 * Returns: { locked: true, lockUntil } if account is now locked, or { locked: false, attemptsRemaining }
 */
export function recordFailedAttempt(username: string): {
  locked: boolean;
  attemptsRemaining: number;
  lockUntil?: Date;
  remainingTimeSeconds?: number;
} {
  const key = username.toLowerCase();
  const now = Date.now();
  
  let record = attemptStore.get(key);
  
  if (!record) {
    record = {
      attempts: 1,
      firstAttemptAt: now,
      lockUntil: null,
    };
    attemptStore.set(key, record);
    return { locked: false, attemptsRemaining: MAX_ATTEMPTS - 1 };
  }
  
  // If window expired, start fresh
  if (now - record.firstAttemptAt > LOCKOUT_DURATION_MS) {
    record = {
      attempts: 1,
      firstAttemptAt: now,
      lockUntil: null,
    };
    attemptStore.set(key, record);
    return { locked: false, attemptsRemaining: MAX_ATTEMPTS - 1 };
  }
  
  record.attempts += 1;
  
  // Check if should lock
  if (record.attempts >= MAX_ATTEMPTS) {
    record.lockUntil = now + LOCKOUT_DURATION_MS;
    attemptStore.set(key, record);
    return { 
      locked: true, 
      attemptsRemaining: 0,
      lockUntil: new Date(record.lockUntil),
      remainingTimeSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
    };
  }
  
  attemptStore.set(key, record);
  return { locked: false, attemptsRemaining: MAX_ATTEMPTS - record.attempts };
}

/**
 * Record a successful login - clears the attempt record
 */
export function recordSuccessfulLogin(username: string): void {
  const key = username.toLowerCase();
  attemptStore.delete(key);
}

/**
 * Get the current attempt status for a user (for logging/monitoring)
 */
export function getAttemptStatus(username: string): {
  attempts: number;
  isLocked: boolean;
  lockUntil?: Date;
} {
  const key = username.toLowerCase();
  const record = attemptStore.get(key);
  
  if (!record) {
    return { attempts: 0, isLocked: false };
  }
  
  const now = Date.now();
  const isLocked = record.lockUntil !== null && now < record.lockUntil;
  
  return {
    attempts: record.attempts,
    isLocked,
    lockUntil: record.lockUntil ? new Date(record.lockUntil) : undefined,
  };
}
