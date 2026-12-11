import { closePool, initDatabase, query } from "../config/db.js";
import { RowDataPacket } from "mysql2/promise";

async function main() {
  console.log("[DB INIT] Connecting to MySQL and ensuring svsvr_* tables exist...");
  await initDatabase();

  const tables = await query<RowDataPacket[]>("SHOW TABLES LIKE 'svsvr_%'");
  console.log("[DB INIT] Verified svsvr_* tables:", tables.map((r) => Object.values(r)[0]));

  await closePool();
}

main().catch((err) => {
  console.error("[DB INIT] Error:", err);
  process.exit(1);
});
