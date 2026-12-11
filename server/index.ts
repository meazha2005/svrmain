import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { env } from "./config/env.js";
import { initDatabase } from "./config/db.js";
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

const allowedOrigins = new Set(
  [env.FRONTEND_URL, "http://localhost:5173", "http://localhost:5000"].filter(Boolean)
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin) || env.NODE_ENV !== "production") {
        callback(null, true);
      } else {
        callback(new Error("CORS origin not allowed"));
      }
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

app.use("/api", apiRateLimiter);
app.use("/api", publicRoutes);
app.use("/api/admin", adminRoutes);

app.use("/api/*", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found" });
});

// Serve built Vite SPA in production (or when dist exists)
const distDir = path.resolve(__dirname, "../dist");
const indexHtml = path.join(distDir, "index.html");

if (fs.existsSync(distDir) && fs.existsSync(indexHtml)) {
  app.use(express.static(distDir, { maxAge: "7d" }));
  app.get("*", (_req, res) => {
    res.sendFile(indexHtml);
  });
}

app.use(errorHandler);

async function start() {
  try {
    await initDatabase();
    app.listen(env.PORT, () => {
      console.log(`[SERVER] Sri Vinayaga Rings API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
    });
  } catch (err) {
    console.error("[SERVER] Failed to start:", err);
    process.exit(1);
  }
}

start();
