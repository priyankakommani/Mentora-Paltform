import { Request, Response, NextFunction } from "express";

import { verify } from "jsonwebtoken";
import { config } from "../config";
import { fail, type JwtPayload } from "../types";

// Verifies the Bearer JWT and attaches the decoded payload to req.user
export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json(fail("Missing or invalid Authorization header"));
    return;
  }

  const token = authHeader.slice(7);

  try {
    const payload = verify(token, config.jwtSecret) as unknown as JwtPayload;
    req.user = payload;
    next();
  } catch {
    res.status(401).json(fail("Invalid or expired token"));
  }
}

// Role guard — must be used AFTER authMiddleware
export function requireRole(...roles: Array<"PARENT" | "MENTOR">) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json(fail(`Access denied. Required role: ${roles.join(" or ")}`));
      return;
    }
    next();
  };
}
