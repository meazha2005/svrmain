import { env } from "./config/env.js";
import app, { ensureDatabaseReady } from "./app.js";

async function start() {
  try {
    await ensureDatabaseReady();
    app.listen(env.PORT, () => {
      console.log(`[SERVER] Sri Vinayaga Rings API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
    });
  } catch (err) {
    console.error("[SERVER] Failed to start:", err);
    process.exit(1);
  }
}

start();
