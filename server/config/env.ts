import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

function requireEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  PORT: Number(process.env.PORT || 5000),
  NODE_ENV: process.env.NODE_ENV || "development",
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:5173",

  DB_HOST: requireEnv("DB_HOST"),
  DB_PORT: Number(process.env.DB_PORT || 3306),
  DB_USER: requireEnv("DB_USER"),
  DB_PASS: process.env.DB_PASS ?? "",
  DB_NAME: requireEnv("DB_NAME"),

  SMTP_HOST: process.env.SMTP_HOST || "smtp.gmail.com",
  SMTP_PORT: Number(process.env.SMTP_PORT || 587),
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_PASS: process.env.SMTP_PASS || "",
  ADMIN_NOTIFY_EMAIL: process.env.ADMIN_NOTIFY_EMAIL || "srivinayagarings1982@gmail.com",

  PHP_STORAGE_URL: process.env.PHP_STORAGE_URL || "",
  PHP_STORAGE_DELETE_URL: process.env.PHP_STORAGE_DELETE_URL || "",
  PHP_STORAGE_SECRET: process.env.PHP_STORAGE_SECRET || "",

  ADMIN_USERNAME: process.env.ADMIN_USERNAME || "admin",
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || "AdmiN@765",
  JWT_SECRET: requireEnv(
    "JWT_SECRET",
    process.env.NODE_ENV === "production" ? undefined : "dev-only-change-in-production-jwt-secret"
  ),
};
