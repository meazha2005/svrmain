import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { env } from "./config/env.js";
import { ensureDatabaseReady } from "./config/db.js";
import { apiRateLimiter, errorHandler } from "./middleware/security.js";
import publicRoutes from "./routes/public.js";
import adminRoutes from "./routes/admin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: false, // Allow Google Maps iframe and remote PHP storage images
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

const configuredOrigins = new Set<string>(
  [
    ...env.FRONTEND_URL.split(",").map((s) => s.trim()).filter(Boolean),
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : "",
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "",
    "http://localhost:5173",
    "http://localhost:5000",
  ].filter(Boolean)
);

app.use(
  cors((req, callback) => {
    const origin = req.headers.origin;
    if (!origin || env.NODE_ENV !== "production" || configuredOrigins.has(origin)) {
      callback(null, { origin: true, credentials: true });
      return;
    }

    const rawHost = req.headers["x-forwarded-host"] || req.headers.host || "";
    const reqHost = Array.isArray(rawHost) ? rawHost[0] : rawHost;
    try {
      const originHost = new URL(origin).host;
      if (reqHost && originHost === reqHost) {
        callback(null, { origin: true, credentials: true });
        return;
      }
    } catch {
      // Ignore malformed Origin headers
    }

    callback(new Error("CORS origin not allowed"), { origin: false });
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

app.use("/api", apiRateLimiter);
app.use("/api", async (req, _res, next) => {
  if (req.path === "/health" || req.path === "/config") {
    next();
    return;
  }
  try {
    await ensureDatabaseReady();
    next();
  } catch (err) {
    next(err);
  }
});

app.use("/api", publicRoutes);
app.use("/api/admin", adminRoutes);

app.use("/api/*", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found" });
});

// Serve built Vite SPA when running directly via Node (Vercel edge serves dist/ directly)
if (!env.IS_VERCEL) {
  const distDir = path.resolve(__dirname, "../dist");
  const indexHtml = path.join(distDir, "index.html");

  if (fs.existsSync(distDir) && fs.existsSync(indexHtml)) {
    app.use(express.static(distDir, { maxAge: "7d" }));
    app.get("*", (_req, res) => {
      res.sendFile(indexHtml);
    });
  }
}

app.use(errorHandler);

export { ensureDatabaseReady };
export default app;
