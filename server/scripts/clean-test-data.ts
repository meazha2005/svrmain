import { closePool, execute, query } from "../config/db.js";
import { RowDataPacket } from "mysql2/promise";

async function main() {
  console.log("[DB CLEAN] Cleaning all transactional & catalog test data from svsvr_* tables...");
  await execute("DELETE FROM svsvr_order_items");
  await execute("DELETE FROM svsvr_orders");
  await execute("DELETE FROM svsvr_contacts");
  await execute("DELETE FROM svsvr_gallery");
  await execute("DELETE FROM svsvr_product_prices");
  await execute("DELETE FROM svsvr_product_sizes");
  await execute("DELETE FROM svsvr_products");

  const counts = await Promise.all([
    query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM svsvr_users"),
    query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM svsvr_products"),
    query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM svsvr_orders"),
    query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM svsvr_contacts"),
    query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM svsvr_gallery"),
  ]);

  console.log("[DB CLEAN] Row counts after cleanup:", {
    svsvr_users: counts[0][0].c,
    svsvr_products: counts[1][0].c,
    svsvr_orders: counts[2][0].c,
    svsvr_contacts: counts[3][0].c,
    svsvr_gallery: counts[4][0].c,
  });

  await closePool();
}

main().catch((err) => {
  console.error("[DB CLEAN] Error:", err);
  process.exit(1);
});
