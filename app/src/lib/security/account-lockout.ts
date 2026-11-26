interface LockState {
  failures: number;
  lockedUntil: number;
}

const lockoutMap = new Map<string, LockState>();
const MAX_FAILURES = 5;
const BASE_LOCK_MS = 15 * 60 * 1000;

export function getLockoutStatus(identifier: string): {
  locked: boolean;
  retryAfterSeconds: number;
} {
  const state = lockoutMap.get(identifier.toLowerCase());
  if (!state) return { locked: false, retryAfterSeconds: 0 };
  const now = Date.now();
  if (state.lockedUntil > now) {
    return {
      locked: true,
      retryAfterSeconds: Math.ceil((state.lockedUntil - now) / 1000),
    };
  }
  return { locked: false, retryAfterSeconds: 0 };
}

export function recordAuthFailure(identifier: string): {
  locked: boolean;
  failures: number;
  retryAfterSeconds: number;
} {
  const key = identifier.toLowerCase();
  const prev = lockoutMap.get(key) ?? { failures: 0, lockedUntil: 0 };
  const failures = prev.failures + 1;
  let lockedUntil = prev.lockedUntil;

  if (failures >= MAX_FAILURES) {
    const multiplier = Math.min(4, Math.pow(2, failures - MAX_FAILURES));
    lockedUntil = Date.now() + BASE_LOCK_MS * multiplier;
  }

  lockoutMap.set(key, { failures, lockedUntil });
  const now = Date.now();
  return {
    locked: lockedUntil > now,
    failures,
    retryAfterSeconds: lockedUntil > now ? Math.ceil((lockedUntil - now) / 1000) : 0,
  };
}

export function clearAuthFailures(identifier: string): void {
  lockoutMap.delete(identifier.toLowerCase());
}
