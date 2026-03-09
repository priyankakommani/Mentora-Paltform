// ─── JWT Payload ─────────────────────────────────────────────────────────────
export interface JwtPayload {
  sub: number;   // user id (serial)
  email: string;
  role: "PARENT" | "MENTOR";
  iat?: number;
  exp?: number;
}

// ─── Express Request Augmentation ─────────────────────────────────────────────
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

// ─── API Response Helpers ─────────────────────────────────────────────────────
export interface ApiSuccess<T = unknown> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  details?: unknown;
}

export function ok<T>(data: T): ApiSuccess<T> {
  return { success: true, data };
}

export function fail(error: string, details?: unknown): ApiError {
  return { success: false, error, ...(details ? { details } : {}) };
}
