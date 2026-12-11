import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const env = {
  PORT: Number(process.env.PORT || 5000),
  NODE_ENV: process.env.NODE_ENV || "development",
  IS_VERCEL: Boolean(process.env.VERCEL),
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",

  DB_HOST: process.env.DB_HOST?.trim() || "",
  DB_PORT: Number(process.env.DB_PORT || 3306),
  DB_USER: process.env.DB_USER?.trim() || "",
  DB_PASS: process.env.DB_PASS ?? "",
  DB_NAME: process.env.DB_NAME?.trim() || "",

  SMTP_HOST: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
  SMTP_PORT: Number(process.env.SMTP_PORT || 587),
  SMTP_USER: process.env.SMTP_USER?.trim() || "",
  SMTP_PASS: process.env.SMTP_PASS || "",
  ADMIN_NOTIFY_EMAIL:
    process.env.ADMIN_NOTIFY_EMAIL?.trim() || "srivinayagarings1982@gmail.com",

  PHP_STORAGE_URL: process.env.PHP_STORAGE_URL?.trim() || "",
  PHP_STORAGE_DELETE_URL: process.env.PHP_STORAGE_DELETE_URL?.trim() || "",
  PHP_STORAGE_SECRET: process.env.PHP_STORAGE_SECRET || "",

  ADMIN_USERNAME: process.env.ADMIN_USERNAME?.trim() || "admin",
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || "AdmiN@765",
  JWT_SECRET:
    process.env.JWT_SECRET?.trim() ||
    (process.env.NODE_ENV === "production"
      ? ""
      : "dev-only-change-in-production-jwt-secret"),
};

export function getMissingDbEnvVars(): string[] {
  const missing: string[] = [];
  if (!env.DB_HOST) missing.push("DB_HOST");
  if (!env.DB_USER) missing.push("DB_USER");
  if (!env.DB_NAME) missing.push("DB_NAME");
  return missing;
}
