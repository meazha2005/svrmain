import app from "../dist-server/app.js";

export default function handler(req, res) {
  const rawUrl = req.url || "/api";
  const qIdx = rawUrl.indexOf("?");
  if (qIdx !== -1) {
    const params = new URLSearchParams(rawUrl.slice(qIdx + 1));
    const rewrittenPath = params.get("__vercel_path");
    if (rewrittenPath !== null) {
      params.delete("__vercel_path");
      const remaining = params.toString();
      const cleanPath = rewrittenPath.replace(/^\/+/, "");
      req.url = `/api${cleanPath ? `/${cleanPath}` : ""}${remaining ? `?${remaining}` : ""}`;
    }
  } else if (rawUrl === "/api/index.js" || rawUrl === "/api/index") {
    req.url = "/api";
  }

  return app(req, res);
}
