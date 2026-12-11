import rateLimit from "express-rate-limit";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { env } from "../config/env.js";

export class AppError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  message: { error: "Too many login attempts. Please wait 15 minutes and try again." },
});

export const publicWriteRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  message: { error: "Too many requests from this IP. Please try again shortly." },
});

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  message: { error: "Rate limit exceeded. Please slow down." },
});

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    const message = firstIssue
      ? `${firstIssue.path.join(".") ? `${firstIssue.path.join(".")}: ` : ""}${firstIssue.message}`
      : "Invalid input";
    res.status(400).json({ error: message, issues: err.issues });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "LIMIT_FILE_SIZE"
  ) {
    res.status(400).json({ error: "Image file size exceeds 5 MB limit." });
    return;
  }

  const dbErr = err as { code?: string };
  if (
    dbErr?.code &&
    ["ETIMEDOUT", "ECONNREFUSED", "EHOSTUNREACH", "ENOTFOUND", "EACCES", "PROTOCOL_CONNECTION_LOST"].includes(
      dbErr.code
    )
  ) {
    console.error("[DB CONNECT ERROR]", dbErr.code, err);
    res.status(503).json({
      error: `Unable to reach database (${dbErr.code}). Ensure Vercel Environment Variables are set and cPanel Remote MySQL allows connections (%).`,
    });
    return;
  }

  if (dbErr?.code === "ER_ACCESS_DENIED_ERROR" || dbErr?.code === "ER_BAD_DB_ERROR") {
    console.error("[DB AUTH ERROR]", dbErr.code, err);
    res.status(503).json({
      error: `Database authentication/schema error (${dbErr.code}). Verify DB_USER, DB_PASS, and DB_NAME environment variables.`,
    });
    return;
  }

  console.error("[API ERROR]", err);
  const msg =
    env.NODE_ENV === "production"
      ? "Internal server error"
      : err instanceof Error
      ? err.message
      : "Internal server error";
  res.status(500).json({ error: msg });
}
