import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { RowDataPacket } from "mysql2/promise";
import { env } from "../config/env.js";
import { query } from "../config/db.js";
import { AppError } from "./security.js";

export const ADMIN_COOKIE_NAME = "svsvr_admin_token";

export interface AdminSessionUser {
  id: number;
  username: string;
  email: string | null;
  role: "admin";
}

declare global {
  namespace Express {
    interface Request {
      admin?: AdminSessionUser;
    }
  }
}

function getJwtSecret(): string {
  if (!env.JWT_SECRET) {
    throw new AppError(
      "Server configuration error: JWT_SECRET environment variable must be set in production.",
      500
    );
  }
  return env.JWT_SECRET;
}

export function signAdminToken(user: AdminSessionUser): string {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: "12h" }
  );
}

export function getCookieOptions(req: Request) {
  const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https";
  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 12 * 60 * 60 * 1000,
  };
}

export async function requireAdmin(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let token: string | undefined = req.cookies?.[ADMIN_COOKIE_NAME];
    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.slice(7).trim();
    }

    if (!token) {
      throw new AppError("Authentication required", 401);
    }

    let decoded: jwt.JwtPayload | string;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError("Session expired or invalid. Please log in again.", 401);
    }

    if (typeof decoded === "string" || !decoded.sub || decoded.role !== "admin") {
      throw new AppError("Unauthorized access", 403);
    }

    const rows = await query<RowDataPacket[]>(
      "SELECT id, username, email, role, is_active FROM svsvr_users WHERE id = ? LIMIT 1",
      [Number(decoded.sub)]
    );

    if (rows.length === 0 || Number(rows[0].is_active) !== 1) {
      throw new AppError("Admin account not found or disabled", 401);
    }

    req.admin = {
      id: Number(rows[0].id),
      username: String(rows[0].username),
      email: rows[0].email ? String(rows[0].email) : null,
      role: "admin",
    };
    next();
  } catch (err) {
    next(err);
  }
}
