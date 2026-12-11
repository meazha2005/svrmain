import crypto from "crypto";
import { Router } from "express";
import { RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { ensureDatabaseReady, execute, query, withTransaction } from "../config/db.js";
import { getMissingDbEnvVars } from "../config/env.js";
import { AppError, asyncHandler, publicWriteRateLimiter } from "../middleware/security.js";
import { fetchProductsWithVariants } from "../services/catalog.js";
import {
  sendContactNotificationEmail,
  sendOrderCreatedEmails,
} from "../services/email.js";
import { contactSchema, createOrderSchema } from "../utils/validation.js";

const router = Router();

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function buildOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `SVR-${y}${m}${d}-${rand}`;
}

router.get("/health", async (_req, res) => {
  const missingEnv = getMissingDbEnvVars();
  if (missingEnv.length > 0) {
    res.status(503).json({
      status: "error",
      database: "not_configured",
      missingEnv,
      error: `Missing database environment variable(s): ${missingEnv.join(", ")}`,
    });
    return;
  }

  try {
    await ensureDatabaseReady();
    await query<RowDataPacket[]>("SELECT 1 AS ok");
    res.json({ status: "ok", database: "connected", timestamp: new Date().toISOString() });
  } catch (err) {
    const dbErr = err as { code?: string; message?: string };
    res.status(503).json({
      status: "error",
      database: "disconnected",
      code: dbErr?.code || "UNKNOWN",
      error:
        dbErr instanceof Error
          ? dbErr.message
          : "Database connection failed. Verify DB credentials and cPanel Remote MySQL access hosts (%).",
    });
  }
});

router.get("/config", (_req, res) => {
  res.json({ currency: "INR" });
});

router.get(
  "/products",
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const featured = req.query.featured === "1" || req.query.featured === "true";
    const sort = typeof req.query.sort === "string" ? req.query.sort : undefined;

    const products = await fetchProductsWithVariants({
      onlyActive: true,
      search,
      featuredOnly: featured,
      sort,
    });

    res.json({ products });
  })
);

router.get(
  "/products/:idOrSlug",
  asyncHandler(async (req, res) => {
    const idOrSlug = String(req.params.idOrSlug || "");
    const list = await fetchProductsWithVariants({
      onlyActive: true,
      productIdOrSlug: idOrSlug,
    });

    if (list.length === 0) {
      throw new AppError("Product not found", 404);
    }

    const product = list[0];
    const allActive = await fetchProductsWithVariants({ onlyActive: true });
    const relatedProducts = allActive.filter((p) => p.id !== product.id).slice(0, 4);

    res.json({ product, relatedProducts });
  })
);

router.get(
  "/gallery",
  asyncHandler(async (req, res) => {
    const category = typeof req.query.category === "string" ? req.query.category : "";
    const rows =
      category && category !== "all"
        ? await query<RowDataPacket[]>(
            "SELECT id, title, caption, category, image_url, sort_order, created_at FROM svsvr_gallery WHERE is_active = 1 AND category = ? ORDER BY sort_order ASC, id DESC",
            [category]
          )
        : await query<RowDataPacket[]>(
            "SELECT id, title, caption, category, image_url, sort_order, created_at FROM svsvr_gallery WHERE is_active = 1 ORDER BY sort_order ASC, id DESC"
          );
    res.json({ items: rows });
  })
);

router.post(
  "/contact",
  publicWriteRateLimiter,
  asyncHandler(async (req, res) => {
    const input = contactSchema.parse(req.body);
    const email = input.email ? input.email.trim() : null;
    const subject = input.subject ? input.subject.trim() : null;

    const result = await execute(
      "INSERT INTO svsvr_contacts (name, phone, email, subject, message, status) VALUES (?, ?, ?, ?, ?, 'new')",
      [input.name, input.phone, email, subject, input.message]
    );

    void sendContactNotificationEmail({
      name: input.name,
      phone: input.phone,
      email,
      subject,
      message: input.message,
    });

    res.status(201).json({
      success: true,
      id: result.insertId,
      message: "Your inquiry has been received. We will contact you shortly.",
    });
  })
);

router.post(
  "/orders",
  publicWriteRateLimiter,
  asyncHandler(async (req, res) => {
    const input = createOrderSchema.parse(req.body);

    const consolidatedMap = new Map<
      string,
      {
        product_id: number;
        size_id: number;
        price_id: number;
        order_unit?: string;
        custom_size?: string;
        quantity: number;
      }
    >();
    for (const item of input.items) {
      const unitKey = item.order_unit ? item.order_unit.trim() : "";
      const customKey = item.custom_size ? item.custom_size.trim() : "";
      const mapKey = `${item.price_id}:${unitKey.toLowerCase()}:${customKey.toLowerCase()}`;
      const existing = consolidatedMap.get(mapKey);
      if (existing) {
        if (existing.product_id !== item.product_id || existing.size_id !== item.size_id) {
          throw new AppError("Mismatched product variant in cart items", 400);
        }
        existing.quantity = round2(existing.quantity + item.quantity);
      } else {
        consolidatedMap.set(mapKey, {
          product_id: item.product_id,
          size_id: item.size_id,
          price_id: item.price_id,
          order_unit: unitKey || undefined,
          custom_size: customKey || undefined,
          quantity: round2(item.quantity),
        });
      }
    }
    const items = Array.from(consolidatedMap.values());

    const outcome = await withTransaction(async (conn) => {
      const priceIds = items.map((i) => i.price_id);
      const placeholders = priceIds.map(() => "?").join(",");

      const [variantRows] = await conn.query<RowDataPacket[]>(
        `SELECT
           pr.id AS price_id,
           pr.product_id,
           pr.size_id,
           pr.unit_name,
           pr.price,
           pr.min_qty,
           pr.stock_qty,
           pr.is_active AS price_active,
           s.size_label,
           s.is_active AS size_active,
           p.name AS product_name,
           p.is_active AS product_active
         FROM svsvr_product_prices pr
         INNER JOIN svsvr_product_sizes s ON s.id = pr.size_id
         INNER JOIN svsvr_products p ON p.id = pr.product_id
         WHERE pr.id IN (${placeholders})
         FOR UPDATE`,
        priceIds
      );

      const variantByPriceId = new Map<number, RowDataPacket>();
      for (const row of variantRows) {
        variantByPriceId.set(Number(row.price_id), row);
      }

      const resolvedItems: Array<{
        product_id: number;
        size_id: number;
        price_id: number;
        product_name: string;
        size_label: string;
        unit_name: string;
        price_unit: string;
        unit_price: number;
        quantity: number;
        matchesPriceUnit: boolean;
      }> = [];

      const allowedOrderUnits = new Map<string, string>([
        ["piece", "Piece"],
        ["kg", "Kg"],
        ["ton", "Ton"],
      ]);

      for (const item of items) {
        const v = variantByPriceId.get(item.price_id);
        if (!v) {
          throw new AppError("One or more selected products are no longer available.", 400);
        }
        if (
          Number(v.product_id) !== item.product_id ||
          Number(v.size_id) !== item.size_id
        ) {
          throw new AppError("Product size/unit variant mismatch.", 400);
        }
        if (!v.product_active || !v.size_active || !v.price_active) {
          throw new AppError(`"${v.product_name}" is currently unavailable.`, 400);
        }

        const priceUnit = String(v.unit_name);
        let chosenUnit = priceUnit;
        if (item.order_unit) {
          const normalized = allowedOrderUnits.get(item.order_unit.toLowerCase());
          if (normalized) {
            chosenUnit = normalized;
          } else if (item.order_unit.toLowerCase() === priceUnit.toLowerCase()) {
            chosenUnit = priceUnit;
          } else {
            throw new AppError(`Invalid order unit "${item.order_unit}". Choose Piece, Kg, or Ton.`, 400);
          }
        }

        const matchesPriceUnit =
          !item.custom_size && chosenUnit.toLowerCase() === priceUnit.toLowerCase();
        const minQty = Number(v.min_qty);
        if (matchesPriceUnit && item.quantity < minQty) {
          throw new AppError(
            `Minimum order quantity for ${v.product_name} (${v.size_label}, ${chosenUnit}) is ${minQty}.`,
            400
          );
        }

        if (
          matchesPriceUnit &&
          v.stock_qty !== null &&
          v.stock_qty !== undefined &&
          item.quantity > Number(v.stock_qty)
        ) {
          throw new AppError(
            `Insufficient stock for ${v.product_name} (${v.size_label}, ${chosenUnit}). Available: ${v.stock_qty}.`,
            400
          );
        }

        const resolvedSizeLabel = item.custom_size
          ? item.custom_size.toLowerCase().startsWith("custom:")
            ? item.custom_size
            : `Custom: ${item.custom_size}`
          : String(v.size_label);

        const basePrice = Number(v.price);
        const resolvedUnitPrice = item.custom_size ? round2(basePrice + 2) : basePrice;

        resolvedItems.push({
          product_id: item.product_id,
          size_id: item.size_id,
          price_id: item.price_id,
          product_name: String(v.product_name),
          size_label: resolvedSizeLabel,
          unit_name: chosenUnit,
          price_unit: priceUnit,
          unit_price: resolvedUnitPrice,
          quantity: item.quantity,
          matchesPriceUnit,
        });
      }

      const orderNumber = buildOrderNumber();
      const customerEmail = input.customer_email ? input.customer_email.trim() : null;
      const addressLine2 = input.address_line2 ? input.address_line2.trim() : null;
      const notes = input.notes ? input.notes.trim() : null;

      const [orderResult] = await conn.execute<ResultSetHeader>(
        `INSERT INTO svsvr_orders (
           order_number, customer_name, customer_phone, customer_email,
           address_line1, address_line2, city, state, pincode, notes,
           order_status
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [
          orderNumber,
          input.customer_name,
          input.customer_phone,
          customerEmail,
          input.address_line1,
          addressLine2,
          input.city,
          input.state,
          input.pincode,
          notes,
        ]
      );

      const orderId = orderResult.insertId;

      for (const line of resolvedItems) {
        await conn.execute(
          `INSERT INTO svsvr_order_items (
             order_id, product_id, size_id, price_id,
             product_name, size_label, unit_name, price_unit, unit_price, quantity
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId,
            line.product_id,
            line.size_id,
            line.price_id,
            line.product_name,
            line.size_label,
            line.unit_name,
            line.price_unit,
            line.unit_price,
            line.quantity,
          ]
        );

        if (line.matchesPriceUnit) {
          await conn.execute(
            "UPDATE svsvr_product_prices SET stock_qty = GREATEST(0, stock_qty - ?) WHERE id = ? AND stock_qty IS NOT NULL",
            [line.quantity, line.price_id]
          );
        }
      }

      return {
        order: {
          id: orderId,
          order_number: orderNumber,
          customer_name: input.customer_name,
          customer_phone: input.customer_phone,
          customer_email: customerEmail,
          address_line1: input.address_line1,
          address_line2: addressLine2,
          city: input.city,
          state: input.state,
          pincode: input.pincode,
          notes,
          order_status: "pending" as const,
          created_at: new Date().toISOString(),
        },
        items: resolvedItems,
      };
    });

    void sendOrderCreatedEmails(outcome.order, outcome.items);

    res.status(201).json(outcome);
  })
);

router.get(
  "/orders/track/:orderNumber",
  asyncHandler(async (req, res) => {
    const orderNumber = String(req.params.orderNumber || "").trim();
    const phoneParam = typeof req.query.phone === "string" ? req.query.phone.trim() : "";

    if (!orderNumber || !phoneParam) {
      throw new AppError("Order number and phone number are required to view order status.", 400);
    }

    const orderRows = await query<RowDataPacket[]>(
      "SELECT * FROM svsvr_orders WHERE order_number = ? LIMIT 1",
      [orderNumber]
    );

    if (orderRows.length === 0) {
      throw new AppError("Order not found.", 404);
    }

    const order = orderRows[0];
    if (normalizePhoneDigits(String(order.customer_phone)) !== normalizePhoneDigits(phoneParam)) {
      throw new AppError("Phone number does not match this order.", 403);
    }

    const items = await query<RowDataPacket[]>(
      "SELECT product_name, size_label, unit_name, price_unit, unit_price, quantity FROM svsvr_order_items WHERE order_id = ?",
      [order.id]
    );

    res.json({
      order: {
        order_number: order.order_number,
        customer_name: order.customer_name,
        customer_phone: order.customer_phone,
        customer_email: order.customer_email,
        address_line1: order.address_line1,
        address_line2: order.address_line2,
        city: order.city,
        state: order.state,
        pincode: order.pincode,
        notes: order.notes,
        order_status: order.order_status,
        created_at: order.created_at,
      },
      items,
    });
  })
);

export default router;
