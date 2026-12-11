import { Router } from "express";
import bcrypt from "bcryptjs";
import multer from "multer";
import { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { execute, query, withTransaction, type SqlValue } from "../config/db.js";
import {
  ADMIN_COOKIE_NAME,
  getCookieOptions,
  requireAdmin,
  signAdminToken,
} from "../middleware/auth.js";
import { AppError, asyncHandler, loginRateLimiter } from "../middleware/security.js";
import { fetchProductsWithVariants } from "../services/catalog.js";
import {
  deleteFromPhpStorage,
  uploadToPhpStorage,
  type UploadFolder,
} from "../services/storage.js";
import { generateUniqueSlug } from "../utils/slug.js";
import {
  adminUpdateContactSchema,
  adminUpdateOrderSchema,
  changePasswordSchema,
  gallerySchema,
  loginSchema,
  productSchema,
} from "../utils/validation.js";

const router = Router();

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError("Only JPG, PNG, WebP, and GIF images are allowed.", 400));
    }
  },
});

// ========================
// AUTHENTICATION ROUTES
// ========================

router.post(
  "/login",
  loginRateLimiter,
  asyncHandler(async (req, res) => {
    const { username, password } = loginSchema.parse(req.body);

    const rows = await query<RowDataPacket[]>(
      "SELECT id, username, email, password_hash, role, is_active FROM svsvr_users WHERE username = ? LIMIT 1",
      [username]
    );

    if (rows.length === 0) {
      throw new AppError("Invalid username or password.", 401);
    }

    const user = rows[0];
    if (Number(user.is_active) !== 1) {
      throw new AppError("This account has been disabled.", 403);
    }

    const valid = await bcrypt.compare(password, String(user.password_hash));
    if (!valid) {
      throw new AppError("Invalid username or password.", 401);
    }

    await execute("UPDATE svsvr_users SET last_login_at = NOW() WHERE id = ?", [
      Number(user.id),
    ]);

    const sessionUser = {
      id: Number(user.id),
      username: String(user.username),
      email: user.email ? String(user.email) : null,
      role: "admin" as const,
    };

    const token = signAdminToken(sessionUser);
    res.cookie(ADMIN_COOKIE_NAME, token, getCookieOptions(req));
    res.json({ user: sessionUser });
  })
);

router.post("/logout", (_req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  res.json({ success: true });
});

// All routes below require authenticated admin
router.use(requireAdmin);

router.get("/me", (req, res) => {
  res.json({ user: req.admin });
});

router.post(
  "/change-password",
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    const adminId = req.admin!.id;

    const rows = await query<RowDataPacket[]>(
      "SELECT password_hash FROM svsvr_users WHERE id = ? LIMIT 1",
      [adminId]
    );
    if (rows.length === 0) {
      throw new AppError("Admin user not found", 404);
    }

    const match = await bcrypt.compare(currentPassword, String(rows[0].password_hash));
    if (!match) {
      throw new AppError("Current password is incorrect.", 400);
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await execute("UPDATE svsvr_users SET password_hash = ? WHERE id = ?", [newHash, adminId]);
    res.json({ success: true, message: "Password updated successfully." });
  })
);

// ========================
// DASHBOARD OVERVIEW
// ========================

router.get(
  "/dashboard",
  asyncHandler(async (_req, res) => {
    const [orderStatsRows] = await Promise.all([
      query<RowDataPacket[]>(
        `SELECT
           COUNT(*) AS total_orders,
           SUM(CASE WHEN order_status = 'pending' THEN 1 ELSE 0 END) AS pending_orders,
           SUM(CASE WHEN order_status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_orders,
           SUM(CASE WHEN order_status = 'delivered' THEN 1 ELSE 0 END) AS delivered_orders
         FROM svsvr_orders`
      ),
    ]);

    const [catalogStatsRows, contactStatsRows, galleryStatsRows, chartRows, recentOrders, recentContacts] =
      await Promise.all([
        query<RowDataPacket[]>(
          `SELECT
             (SELECT COUNT(*) FROM svsvr_products) AS total_products,
             (SELECT COUNT(*) FROM svsvr_products WHERE is_active = 1) AS active_products`
        ),
        query<RowDataPacket[]>(
          `SELECT
             COUNT(*) AS total_contacts,
             SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS unread_contacts
           FROM svsvr_contacts`
        ),
        query<RowDataPacket[]>("SELECT COUNT(*) AS total_gallery FROM svsvr_gallery"),
        query<RowDataPacket[]>(
          `SELECT
             DATE(created_at) AS day,
             COUNT(*) AS orders
           FROM svsvr_orders
           WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
           GROUP BY DATE(created_at)
           ORDER BY day ASC`
        ),
        query<RowDataPacket[]>(
          `SELECT o.id, o.order_number, o.customer_name, o.customer_phone, o.city, o.order_status, o.created_at,
                  COUNT(oi.id) AS items_count
           FROM svsvr_orders o
           LEFT JOIN svsvr_order_items oi ON oi.order_id = o.id
           GROUP BY o.id
           ORDER BY o.id DESC
           LIMIT 5`
        ),
        query<RowDataPacket[]>(
          `SELECT id, name, phone, subject, status, created_at
           FROM svsvr_contacts
           ORDER BY id DESC
           LIMIT 5`
        ),
      ]);

    res.json({
      stats: {
        ...(orderStatsRows[0] || {}),
        ...(catalogStatsRows[0] || {}),
        ...(contactStatsRows[0] || {}),
        ...(galleryStatsRows[0] || {}),
      },
      chart: chartRows,
      recentOrders,
      recentContacts,
    });
  })
);

// ========================
// IMAGE UPLOAD (PHP STORAGE)
// ========================

router.post(
  "/upload",
  uploadMiddleware.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError("Please select an image file to upload.", 400);
    }

    const requestedFolder = typeof req.body.folder === "string" ? req.body.folder : "general";
    const allowedFolders: UploadFolder[] = ["products", "gallery", "general"];
    const folder: UploadFolder = allowedFolders.includes(requestedFolder as UploadFolder)
      ? (requestedFolder as UploadFolder)
      : "general";

    const result = await uploadToPhpStorage(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      folder
    );

    res.status(201).json(result);
  })
);

router.post(
  "/upload/delete",
  asyncHandler(async (req, res) => {
    const url = typeof req.body?.url === "string" ? req.body.url.trim() : "";
    if (!url) {
      throw new AppError("Image URL is required", 400);
    }
    const deleted = await deleteFromPhpStorage(url);
    res.json({ success: true, deleted });
  })
);

// ========================
// PRODUCTS CRUD (WITH SIZES & UNIT PRICES)
// ========================

router.get(
  "/products",
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const products = await fetchProductsWithVariants({
      onlyActive: false,
      search,
    });
    res.json({ products });
  })
);

router.get(
  "/products/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid product ID", 400);

    const list = await fetchProductsWithVariants({
      onlyActive: false,
      productIdOrSlug: id,
    });
    if (list.length === 0) throw new AppError("Product not found", 404);
    res.json({ product: list[0] });
  })
);

router.post(
  "/products",
  asyncHandler(async (req, res) => {
    const input = productSchema.parse(req.body);
    const slug = await generateUniqueSlug("svsvr_products", input.name);

    const newProductId = await withTransaction(async (conn) => {
      const [prodResult] = await conn.execute<ResultSetHeader>(
        `INSERT INTO svsvr_products (
           name, slug, short_description, description,
           specifications, image_url, is_featured, is_active, sort_order
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.name,
          slug,
          input.short_description || null,
          input.description || null,
          input.specifications || null,
          input.image_url || null,
          input.is_featured ? 1 : 0,
          input.is_active ? 1 : 0,
          input.sort_order,
        ]
      );

      const productId = prodResult.insertId;

      for (let sIdx = 0; sIdx < input.sizes.length; sIdx++) {
        const size = input.sizes[sIdx];
        const [sizeRes] = await conn.execute<ResultSetHeader>(
          "INSERT INTO svsvr_product_sizes (product_id, size_label, sku, sort_order, is_active) VALUES (?, ?, ?, ?, ?)",
          [productId, size.size_label, size.sku || null, size.sort_order ?? sIdx, size.is_active ? 1 : 0]
        );
        const sizeId = sizeRes.insertId;

        const seenUnits = new Set<string>();
        for (let pIdx = 0; pIdx < size.prices.length; pIdx++) {
          const pr = size.prices[pIdx];
          const unitKey = pr.unit_name.trim().toLowerCase();
          if (seenUnits.has(unitKey)) {
            throw new AppError(
              `Duplicate unit "${pr.unit_name}" under size "${size.size_label}".`,
              400
            );
          }
          seenUnits.add(unitKey);

          const stockVal =
            pr.stock_qty === null || pr.stock_qty === undefined
              ? null
              : Number(pr.stock_qty);

          await conn.execute(
            `INSERT INTO svsvr_product_prices (
               product_id, size_id, unit_name, unit_description,
               price, min_qty, stock_qty, sort_order, is_active
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              productId,
              sizeId,
              pr.unit_name.trim(),
              pr.unit_description || null,
              pr.price,
              pr.min_qty,
              stockVal,
              pr.sort_order ?? pIdx,
              pr.is_active ? 1 : 0,
            ]
          );
        }
      }

      return productId;
    });

    const created = await fetchProductsWithVariants({
      onlyActive: false,
      productIdOrSlug: newProductId,
    });
    res.status(201).json({ product: created[0] });
  })
);

router.put(
  "/products/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid product ID", 400);

    const existingRows = await query<RowDataPacket[]>(
      "SELECT id FROM svsvr_products WHERE id = ? LIMIT 1",
      [id]
    );
    if (existingRows.length === 0) throw new AppError("Product not found", 404);

    const input = productSchema.parse(req.body);
    const slug = await generateUniqueSlug("svsvr_products", input.name, id);

    await withTransaction(async (conn) => {
      await conn.execute(
        `UPDATE svsvr_products
         SET name = ?, slug = ?, short_description = ?,
             description = ?, specifications = ?, image_url = ?,
             is_featured = ?, is_active = ?, sort_order = ?
         WHERE id = ?`,
        [
          input.name,
          slug,
          input.short_description || null,
          input.description || null,
          input.specifications || null,
          input.image_url || null,
          input.is_featured ? 1 : 0,
          input.is_active ? 1 : 0,
          input.sort_order,
          id,
        ]
      );

      // Fetch existing size IDs for smart sync
      const [oldSizes] = await conn.query<RowDataPacket[]>(
        "SELECT id FROM svsvr_product_sizes WHERE product_id = ?",
        [id]
      );
      const existingSizeIds = new Set(oldSizes.map((r) => Number(r.id)));
      const keptSizeIds = new Set<number>();

      for (let sIdx = 0; sIdx < input.sizes.length; sIdx++) {
        const size = input.sizes[sIdx];
        let sizeId: number;

        if (size.id && existingSizeIds.has(size.id)) {
          sizeId = size.id;
          keptSizeIds.add(sizeId);
          await conn.execute(
            "UPDATE svsvr_product_sizes SET size_label = ?, sku = ?, sort_order = ?, is_active = ? WHERE id = ? AND product_id = ?",
            [size.size_label, size.sku || null, size.sort_order ?? sIdx, size.is_active ? 1 : 0, sizeId, id]
          );
        } else {
          const [insSize] = await conn.execute<ResultSetHeader>(
            "INSERT INTO svsvr_product_sizes (product_id, size_label, sku, sort_order, is_active) VALUES (?, ?, ?, ?, ?)",
            [id, size.size_label, size.sku || null, size.sort_order ?? sIdx, size.is_active ? 1 : 0]
          );
          sizeId = insSize.insertId;
          keptSizeIds.add(sizeId);
        }

        // Sync prices under this size
        const [oldPrices] = await conn.query<RowDataPacket[]>(
          "SELECT id FROM svsvr_product_prices WHERE size_id = ?",
          [sizeId]
        );
        const existingPriceIds = new Set(oldPrices.map((r) => Number(r.id)));
        const keptPriceIds = new Set<number>();
        const seenUnits = new Set<string>();

        // Delete removed prices first so unit_name uniqueness never collides on rename/swap
        const incomingExistingPriceIds = new Set(
          size.prices.filter((p) => p.id && existingPriceIds.has(p.id)).map((p) => p.id!)
        );
        for (const oldPriceId of existingPriceIds) {
          if (!incomingExistingPriceIds.has(oldPriceId)) {
            await conn.execute("DELETE FROM svsvr_product_prices WHERE id = ?", [oldPriceId]);
          }
        }

        for (let pIdx = 0; pIdx < size.prices.length; pIdx++) {
          const pr = size.prices[pIdx];
          const unitKey = pr.unit_name.trim().toLowerCase();
          if (seenUnits.has(unitKey)) {
            throw new AppError(
              `Duplicate unit "${pr.unit_name}" under size "${size.size_label}".`,
              400
            );
          }
          seenUnits.add(unitKey);

          const stockVal =
            pr.stock_qty === null || pr.stock_qty === undefined
              ? null
              : Number(pr.stock_qty);

          if (pr.id && existingPriceIds.has(pr.id)) {
            keptPriceIds.add(pr.id);
            await conn.execute(
              `UPDATE svsvr_product_prices
               SET unit_name = ?, unit_description = ?, price = ?, min_qty = ?,
                   stock_qty = ?, sort_order = ?, is_active = ?
               WHERE id = ? AND size_id = ?`,
              [
                pr.unit_name.trim(),
                pr.unit_description || null,
                pr.price,
                pr.min_qty,
                stockVal,
                pr.sort_order ?? pIdx,
                pr.is_active ? 1 : 0,
                pr.id,
                sizeId,
              ]
            );
          } else {
            const [insPrice] = await conn.execute<ResultSetHeader>(
              `INSERT INTO svsvr_product_prices (
                 product_id, size_id, unit_name, unit_description,
                 price, min_qty, stock_qty, sort_order, is_active
               ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                id,
                sizeId,
                pr.unit_name.trim(),
                pr.unit_description || null,
                pr.price,
                pr.min_qty,
                stockVal,
                pr.sort_order ?? pIdx,
                pr.is_active ? 1 : 0,
              ]
            );
            keptPriceIds.add(insPrice.insertId);
          }
        }
      }

      // Delete sizes that were removed
      for (const oldSizeId of existingSizeIds) {
        if (!keptSizeIds.has(oldSizeId)) {
          await conn.execute("DELETE FROM svsvr_product_sizes WHERE id = ? AND product_id = ?", [
            oldSizeId,
            id,
          ]);
        }
      }
    });

    const updated = await fetchProductsWithVariants({
      onlyActive: false,
      productIdOrSlug: id,
    });
    res.json({ product: updated[0] });
  })
);

router.delete(
  "/products/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid product ID", 400);

    const existing = await query<RowDataPacket[]>(
      "SELECT image_url FROM svsvr_products WHERE id = ? LIMIT 1",
      [id]
    );
    if (existing.length === 0) throw new AppError("Product not found", 404);

    await execute("DELETE FROM svsvr_products WHERE id = ?", [id]);
    if (existing[0].image_url) {
      void deleteFromPhpStorage(String(existing[0].image_url));
    }

    res.json({ success: true });
  })
);

// ========================
// ORDERS MANAGEMENT
// ========================

router.get(
  "/orders",
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const orderStatus = typeof req.query.order_status === "string" ? req.query.order_status : "";

    const where: string[] = [];
    const params: SqlValue[] = [];

    if (search) {
      const like = `%${search}%`;
      where.push("(o.order_number LIKE ? OR o.customer_name LIKE ? OR o.customer_phone LIKE ? OR o.city LIKE ?)");
      params.push(like, like, like, like);
    }
    if (orderStatus && orderStatus !== "all") {
      where.push("o.order_status = ?");
      params.push(orderStatus);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

    const orders = await query<RowDataPacket[]>(
      `SELECT
         o.*,
         COUNT(oi.id) AS items_count
       FROM svsvr_orders o
       LEFT JOIN svsvr_order_items oi ON oi.order_id = o.id
       ${whereSql}
       GROUP BY o.id
       ORDER BY o.id DESC
       LIMIT 200`,
      params
    );

    res.json({ orders });
  })
);

router.get(
  "/orders/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid order ID", 400);

    const orderRows = await query<RowDataPacket[]>(
      "SELECT * FROM svsvr_orders WHERE id = ? LIMIT 1",
      [id]
    );
    if (orderRows.length === 0) throw new AppError("Order not found", 404);

    const items = await query<RowDataPacket[]>(
      "SELECT * FROM svsvr_order_items WHERE order_id = ?",
      [id]
    );

    res.json({ order: orderRows[0], items });
  })
);

router.patch(
  "/orders/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid order ID", 400);

    const input = adminUpdateOrderSchema.parse(req.body);

    const updatedOrder = await withTransaction(async (conn) => {
      const [rows] = await conn.query<RowDataPacket[]>(
        "SELECT * FROM svsvr_orders WHERE id = ? LIMIT 1 FOR UPDATE",
        [id]
      );
      if (rows.length === 0) throw new AppError("Order not found", 404);

      const current = rows[0];
      const nextOrderStatus = input.order_status ?? current.order_status;
      const nextNotes = input.admin_notes !== undefined ? input.admin_notes : current.admin_notes;

      await conn.execute(
        "UPDATE svsvr_orders SET order_status = ?, admin_notes = ? WHERE id = ?",
        [nextOrderStatus, nextNotes, id]
      );

      // Restore tracked stock when transitioning an order to cancelled (when ordered in same unit as listed price)
      if (current.order_status !== "cancelled" && nextOrderStatus === "cancelled") {
        const [orderItems] = await conn.query<RowDataPacket[]>(
          "SELECT price_id, unit_name, price_unit, quantity FROM svsvr_order_items WHERE order_id = ?",
          [id]
        );
        for (const line of orderItems) {
          if (
            line.price_id &&
            String(line.unit_name || "").toLowerCase() === String(line.price_unit || "Kg").toLowerCase()
          ) {
            await conn.execute(
              "UPDATE svsvr_product_prices SET stock_qty = stock_qty + ? WHERE id = ? AND stock_qty IS NOT NULL",
              [Number(line.quantity), Number(line.price_id)]
            );
          }
        }
      }

      const [refreshed] = await conn.query<RowDataPacket[]>(
        "SELECT * FROM svsvr_orders WHERE id = ? LIMIT 1",
        [id]
      );
      return refreshed[0];
    });

    res.json({ order: updatedOrder });
  })
);

// ========================
// CONTACTS MANAGEMENT
// ========================

router.get(
  "/contacts",
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === "string" ? req.query.status : "";
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const where: string[] = [];
    const params: SqlValue[] = [];

    if (status && status !== "all") {
      where.push("status = ?");
      params.push(status);
    }
    if (search) {
      const like = `%${search}%`;
      where.push("(name LIKE ? OR phone LIKE ? OR email LIKE ? OR message LIKE ?)");
      params.push(like, like, like, like);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
    const contacts = await query<RowDataPacket[]>(
      `SELECT * FROM svsvr_contacts ${whereSql} ORDER BY id DESC LIMIT 200`,
      params
    );

    res.json({ contacts });
  })
);

router.patch(
  "/contacts/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid contact ID", 400);

    const existing = await query<RowDataPacket[]>(
      "SELECT * FROM svsvr_contacts WHERE id = ? LIMIT 1",
      [id]
    );
    if (existing.length === 0) throw new AppError("Contact entry not found", 404);

    const input = adminUpdateContactSchema.parse(req.body);
    const nextStatus = input.status ?? existing[0].status;
    const nextNotes = input.admin_notes !== undefined ? input.admin_notes : existing[0].admin_notes;

    await execute("UPDATE svsvr_contacts SET status = ?, admin_notes = ? WHERE id = ?", [
      nextStatus,
      nextNotes,
      id,
    ]);

    const updated = await query<RowDataPacket[]>(
      "SELECT * FROM svsvr_contacts WHERE id = ? LIMIT 1",
      [id]
    );
    res.json({ contact: updated[0] });
  })
);

router.delete(
  "/contacts/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid contact ID", 400);

    await execute("DELETE FROM svsvr_contacts WHERE id = ?", [id]);
    res.json({ success: true });
  })
);

// ========================
// GALLERY MANAGEMENT
// ========================

router.get(
  "/gallery",
  asyncHandler(async (_req, res) => {
    const items = await query<RowDataPacket[]>(
      "SELECT * FROM svsvr_gallery ORDER BY sort_order ASC, id DESC"
    );
    res.json({ items });
  })
);

router.post(
  "/gallery",
  asyncHandler(async (req, res) => {
    const input = gallerySchema.parse(req.body);
    const result = await execute(
      "INSERT INTO svsvr_gallery (title, caption, category, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)",
      [
        input.title,
        input.caption || null,
        input.category || null,
        input.image_url,
        input.sort_order,
        input.is_active ? 1 : 0,
      ]
    );
    const rows = await query<RowDataPacket[]>(
      "SELECT * FROM svsvr_gallery WHERE id = ?",
      [result.insertId]
    );
    res.status(201).json({ item: rows[0] });
  })
);

router.put(
  "/gallery/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid gallery ID", 400);

    const existing = await query<RowDataPacket[]>(
      "SELECT * FROM svsvr_gallery WHERE id = ? LIMIT 1",
      [id]
    );
    if (existing.length === 0) throw new AppError("Gallery item not found", 404);

    const input = gallerySchema.parse(req.body);
    await execute(
      "UPDATE svsvr_gallery SET title = ?, caption = ?, category = ?, image_url = ?, sort_order = ?, is_active = ? WHERE id = ?",
      [
        input.title,
        input.caption || null,
        input.category || null,
        input.image_url,
        input.sort_order,
        input.is_active ? 1 : 0,
        id,
      ]
    );
    const rows = await query<RowDataPacket[]>(
      "SELECT * FROM svsvr_gallery WHERE id = ?",
      [id]
    );
    res.json({ item: rows[0] });
  })
);

router.delete(
  "/gallery/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid gallery ID", 400);

    const existing = await query<RowDataPacket[]>(
      "SELECT image_url FROM svsvr_gallery WHERE id = ? LIMIT 1",
      [id]
    );
    if (existing.length === 0) throw new AppError("Gallery item not found", 404);

    await execute("DELETE FROM svsvr_gallery WHERE id = ?", [id]);
    if (existing[0].image_url) {
      void deleteFromPhpStorage(String(existing[0].image_url));
    }
    res.json({ success: true });
  })
);

export default router;
