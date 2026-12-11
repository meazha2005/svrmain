import mysql, { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import bcrypt from "bcryptjs";
import { env, getMissingDbEnvVars } from "./env.js";
import { AppError } from "../middleware/security.js";

let poolInstance: Pool | null = null;
let readyPromise: Promise<void> | null = null;

export function getPool(): Pool {
  if (!poolInstance) {
    const missing = getMissingDbEnvVars();
    if (missing.length > 0) {
      throw new AppError(
        `Database configuration missing environment variable(s): ${missing.join(", ")}. Add them in Vercel Project Settings -> Environment Variables.`,
        503
      );
    }

    poolInstance = mysql.createPool({
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASS,
      database: env.DB_NAME,
      waitForConnections: true,
      connectionLimit: env.IS_VERCEL ? 3 : 10,
      maxIdle: env.IS_VERCEL ? 2 : 10,
      idleTimeout: 30000,
      connectTimeout: 10000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      decimalNumbers: true,
      timezone: "+00:00",
    });
  }
  return poolInstance;
}

export async function closePool(): Promise<void> {
  if (poolInstance) {
    const closing = poolInstance;
    poolInstance = null;
    readyPromise = null;
    await closing.end();
  }
}

export type SqlValue = string | number | boolean | null | Date | Buffer;

export async function query<T extends RowDataPacket[]>(
  sql: string,
  params: SqlValue[] = []
): Promise<T> {
  const [rows] = await getPool().query<T>(sql, params);
  return rows;
}

export async function execute(
  sql: string,
  params: SqlValue[] = []
): Promise<ResultSetHeader> {
  const [result] = await getPool().execute<ResultSetHeader>(sql, params);
  return result;
}

export async function withTransaction<T>(
  fn: (conn: PoolConnection) => Promise<T>
): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS svsvr_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(64) NOT NULL,
    email VARCHAR(191) NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin') NOT NULL DEFAULT 'admin',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    last_login_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_svsvr_username (username)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS svsvr_products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(220) NOT NULL,
    short_description VARCHAR(500) NULL,
    description TEXT NULL,
    specifications TEXT NULL,
    image_url VARCHAR(500) NULL,
    is_featured TINYINT(1) NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_svsvr_prod_slug (slug),
    KEY idx_svsvr_prod_active (is_active, is_featured)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS svsvr_product_sizes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    size_label VARCHAR(100) NOT NULL,
    sku VARCHAR(80) NULL,
    sort_order INT NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_svsvr_size_prod (product_id),
    CONSTRAINT fk_svsvr_size_prod FOREIGN KEY (product_id)
      REFERENCES svsvr_products(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS svsvr_product_prices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    size_id INT NOT NULL,
    unit_name VARCHAR(60) NOT NULL,
    unit_description VARCHAR(160) NULL,
    price DECIMAL(12,2) NOT NULL,
    min_qty DECIMAL(10,2) NOT NULL DEFAULT 1.00,
    stock_qty DECIMAL(12,2) NULL,
    sort_order INT NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_svsvr_size_unit (size_id, unit_name),
    KEY idx_svsvr_price_prod (product_id),
    CONSTRAINT fk_svsvr_price_prod FOREIGN KEY (product_id)
      REFERENCES svsvr_products(id) ON DELETE CASCADE,
    CONSTRAINT fk_svsvr_price_size FOREIGN KEY (size_id)
      REFERENCES svsvr_product_sizes(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS svsvr_gallery (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    caption VARCHAR(500) NULL,
    category VARCHAR(80) NULL,
    image_url VARCHAR(500) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS svsvr_orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(40) NOT NULL,
    customer_name VARCHAR(120) NOT NULL,
    customer_phone VARCHAR(30) NOT NULL,
    customer_email VARCHAR(191) NULL,
    address_line1 VARCHAR(300) NOT NULL,
    address_line2 VARCHAR(300) NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL DEFAULT 'Tamil Nadu',
    pincode VARCHAR(20) NOT NULL,
    notes TEXT NULL,
    order_status ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
    admin_notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_svsvr_order_no (order_number),
    KEY idx_svsvr_order_phone (customer_phone),
    KEY idx_svsvr_order_status (order_status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS svsvr_order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NULL,
    size_id INT NULL,
    price_id INT NULL,
    product_name VARCHAR(200) NOT NULL,
    size_label VARCHAR(100) NOT NULL,
    unit_name VARCHAR(60) NOT NULL,
    price_unit VARCHAR(60) NOT NULL DEFAULT 'Kg',
    unit_price DECIMAL(12,2) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    KEY idx_svsvr_item_order (order_id),
    CONSTRAINT fk_svsvr_item_order FOREIGN KEY (order_id)
      REFERENCES svsvr_orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_svsvr_item_prod FOREIGN KEY (product_id)
      REFERENCES svsvr_products(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS svsvr_contacts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(191) NULL,
    subject VARCHAR(200) NULL,
    message TEXT NOT NULL,
    status ENUM('new', 'read', 'replied', 'archived') NOT NULL DEFAULT 'new',
    admin_notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_svsvr_contact_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

async function migrateLegacySchema(): Promise<void> {
  const pool = getPool();
  // Remove obsolete payment table if present
  await pool.query("DROP TABLE IF EXISTS svsvr_payments");

  // Remove category_id foreign key/column from svsvr_products if present
  const [prodCols] = await pool.query<RowDataPacket[]>(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'svsvr_products'`,
    [env.DB_NAME]
  );
  if (prodCols.some((c) => String(c.COLUMN_NAME) === "category_id")) {
    const [fks] = await pool.query<RowDataPacket[]>(
      `SELECT CONSTRAINT_NAME
       FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'svsvr_products'
         AND COLUMN_NAME = 'category_id' AND REFERENCED_TABLE_NAME IS NOT NULL`,
      [env.DB_NAME]
    );
    for (const fk of fks) {
      await pool.query(
        `ALTER TABLE svsvr_products DROP FOREIGN KEY \`${String(fk.CONSTRAINT_NAME)}\``
      );
    }

    const [catIdx] = await pool.query<RowDataPacket[]>(
      `SELECT INDEX_NAME
       FROM INFORMATION_SCHEMA.STATISTICS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'svsvr_products' AND INDEX_NAME = 'idx_svsvr_prod_cat'`,
      [env.DB_NAME]
    );
    if (catIdx.length > 0) {
      await pool.query("ALTER TABLE svsvr_products DROP INDEX idx_svsvr_prod_cat");
    }
    await pool.query("ALTER TABLE svsvr_products DROP COLUMN category_id");
  }

  // Remove obsolete categories table
  await pool.query("DROP TABLE IF EXISTS svsvr_categories");

  const [orderCols] = await pool.query<RowDataPacket[]>(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'svsvr_orders'`,
    [env.DB_NAME]
  );
  const colNames = new Set(orderCols.map((c) => String(c.COLUMN_NAME)));
  const dropOrderCols = [
    "payment_method",
    "payment_status",
    "subtotal_amount",
    "total_amount",
    "currency",
  ].filter((c) => colNames.has(c));

  if (dropOrderCols.length > 0) {
    const [orderIdx] = await pool.query<RowDataPacket[]>(
      `SELECT INDEX_NAME
       FROM INFORMATION_SCHEMA.STATISTICS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'svsvr_orders' AND INDEX_NAME = 'idx_svsvr_order_status'`,
      [env.DB_NAME]
    );
    if (orderIdx.length > 0 && colNames.has("payment_status")) {
      await pool.query("ALTER TABLE svsvr_orders DROP INDEX idx_svsvr_order_status");
      await pool.query("ALTER TABLE svsvr_orders ADD INDEX idx_svsvr_order_status (order_status)");
    }
    await pool.query(
      `ALTER TABLE svsvr_orders ${dropOrderCols.map((c) => `DROP COLUMN \`${c}\``).join(", ")}`
    );
  }

  const [itemCols] = await pool.query<RowDataPacket[]>(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'svsvr_order_items'`,
    [env.DB_NAME]
  );
  const itemColNames = new Set(itemCols.map((c) => String(c.COLUMN_NAME)));
  if (itemColNames.has("line_total")) {
    await pool.query("ALTER TABLE svsvr_order_items DROP COLUMN line_total");
  }
  if (!itemColNames.has("price_unit")) {
    await pool.query(
      "ALTER TABLE svsvr_order_items ADD COLUMN price_unit VARCHAR(60) NOT NULL DEFAULT 'Kg' AFTER unit_name"
    );
  }
}

async function isSchemaAlreadyReady(): Promise<boolean> {
  const rows = await query<RowDataPacket[]>(
    `SELECT
       (SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (
          'svsvr_users', 'svsvr_products', 'svsvr_product_sizes', 'svsvr_product_prices',
          'svsvr_orders', 'svsvr_order_items', 'svsvr_gallery', 'svsvr_contacts'
        )) AS table_cnt,
       (SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN ('svsvr_categories', 'svsvr_payments')) AS legacy_cnt,
       (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'svsvr_order_items' AND COLUMN_NAME = 'price_unit') AS has_price_unit`,
    [env.DB_NAME, env.DB_NAME, env.DB_NAME]
  );

  const row = rows[0];
  if (!row) return false;
  if (
    Number(row.table_cnt) !== 8 ||
    Number(row.legacy_cnt) !== 0 ||
    Number(row.has_price_unit) !== 1
  ) {
    return false;
  }

  const adminRows = await query<RowDataPacket[]>(
    "SELECT id FROM svsvr_users WHERE username = ? LIMIT 1",
    [env.ADMIN_USERNAME]
  );
  return adminRows.length > 0;
}

export async function initDatabase(): Promise<void> {
  const pool = getPool();
  for (const ddl of SCHEMA_STATEMENTS) {
    await pool.query(ddl);
  }

  await migrateLegacySchema();

  const existingAdmins = await query<RowDataPacket[]>(
    "SELECT id FROM svsvr_users WHERE username = ? LIMIT 1",
    [env.ADMIN_USERNAME]
  );

  if (existingAdmins.length === 0) {
    const hash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
    await execute(
      "INSERT INTO svsvr_users (username, email, password_hash, role, is_active) VALUES (?, ?, ?, 'admin', 1)",
      [env.ADMIN_USERNAME, env.ADMIN_NOTIFY_EMAIL, hash]
    );
    console.log(`[DB] Seeded initial admin user "${env.ADMIN_USERNAME}" in svsvr_users.`);
  }
}

export async function ensureDatabaseReady(): Promise<void> {
  if (!readyPromise) {
    readyPromise = (async () => {
      if (await isSchemaAlreadyReady()) {
        return;
      }
      await initDatabase();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  await readyPromise;
}
