import { RowDataPacket } from "mysql2/promise";
import { query, type SqlValue } from "../config/db.js";

export interface ProductPriceRecord {
  id: number;
  product_id: number;
  size_id: number;
  unit_name: string;
  unit_description: string | null;
  price: number;
  min_qty: number;
  stock_qty: number | null;
  sort_order: number;
  is_active: boolean;
}

export interface ProductSizeRecord {
  id: number;
  product_id: number;
  size_label: string;
  sku: string | null;
  sort_order: number;
  is_active: boolean;
  prices: ProductPriceRecord[];
}

export interface ProductRecord {
  id: number;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  specifications: string | null;
  image_url: string | null;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  min_price: number | null;
  max_price: number | null;
  sizes: ProductSizeRecord[];
  created_at: string;
  updated_at: string;
}

export async function fetchProductsWithVariants(options: {
  onlyActive?: boolean;
  search?: string;
  featuredOnly?: boolean;
  sort?: string;
  productIdOrSlug?: string | number;
}): Promise<ProductRecord[]> {
  const where: string[] = [];
  const params: SqlValue[] = [];

  if (options.onlyActive) {
    where.push("p.is_active = 1");
  }

  if (options.featuredOnly) {
    where.push("p.is_featured = 1");
  }

  if (options.search && options.search.trim()) {
    const term = `%${options.search.trim()}%`;
    where.push("(p.name LIKE ? OR p.short_description LIKE ? OR p.description LIKE ?)");
    params.push(term, term, term);
  }

  if (options.productIdOrSlug !== undefined) {
    const val = String(options.productIdOrSlug);
    if (/^\d+$/.test(val)) {
      where.push("(p.id = ? OR p.slug = ?)");
      params.push(Number(val), val);
    } else {
      where.push("p.slug = ?");
      params.push(val);
    }
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  const productRows = await query<RowDataPacket[]>(
    `SELECT p.*
     FROM svsvr_products p
     ${whereSql}
     ORDER BY p.sort_order ASC, p.id DESC`,
    params
  );

  if (productRows.length === 0) return [];

  const productIds = productRows.map((p) => Number(p.id));
  const placeholders = productIds.map(() => "?").join(",");

  const sizeSql = options.onlyActive
    ? `SELECT * FROM svsvr_product_sizes WHERE product_id IN (${placeholders}) AND is_active = 1 ORDER BY sort_order ASC, id ASC`
    : `SELECT * FROM svsvr_product_sizes WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`;
  const sizeRows = await query<RowDataPacket[]>(sizeSql, productIds);

  const priceSql = options.onlyActive
    ? `SELECT * FROM svsvr_product_prices WHERE product_id IN (${placeholders}) AND is_active = 1 ORDER BY sort_order ASC, id ASC`
    : `SELECT * FROM svsvr_product_prices WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`;
  const priceRows = await query<RowDataPacket[]>(priceSql, productIds);

  const pricesBySize = new Map<number, ProductPriceRecord[]>();
  for (const r of priceRows) {
    const sizeId = Number(r.size_id);
    const list = pricesBySize.get(sizeId) ?? [];
    list.push({
      id: Number(r.id),
      product_id: Number(r.product_id),
      size_id: sizeId,
      unit_name: String(r.unit_name),
      unit_description: r.unit_description ? String(r.unit_description) : null,
      price: Number(r.price),
      min_qty: Number(r.min_qty),
      stock_qty: r.stock_qty === null || r.stock_qty === undefined ? null : Number(r.stock_qty),
      sort_order: Number(r.sort_order),
      is_active: Boolean(r.is_active),
    });
    pricesBySize.set(sizeId, list);
  }

  const sizesByProduct = new Map<number, ProductSizeRecord[]>();
  for (const s of sizeRows) {
    const prodId = Number(s.product_id);
    const sizeId = Number(s.id);
    const prices = pricesBySize.get(sizeId) ?? [];
    if (options.onlyActive && prices.length === 0) continue;

    const list = sizesByProduct.get(prodId) ?? [];
    list.push({
      id: sizeId,
      product_id: prodId,
      size_label: String(s.size_label),
      sku: s.sku ? String(s.sku) : null,
      sort_order: Number(s.sort_order),
      is_active: Boolean(s.is_active),
      prices,
    });
    sizesByProduct.set(prodId, list);
  }

  const mapped: ProductRecord[] = productRows.map((p) => {
    const prodId = Number(p.id);
    const sizes = sizesByProduct.get(prodId) ?? [];
    const allPrices = sizes.flatMap((s) => s.prices.map((pr) => pr.price));
    const minPrice = allPrices.length > 0 ? Math.min(...allPrices) : null;
    const maxPrice = allPrices.length > 0 ? Math.max(...allPrices) : null;

    return {
      id: prodId,
      name: String(p.name),
      slug: String(p.slug),
      short_description: p.short_description ? String(p.short_description) : null,
      description: p.description ? String(p.description) : null,
      specifications: p.specifications ? String(p.specifications) : null,
      image_url: p.image_url ? String(p.image_url) : null,
      is_featured: Boolean(p.is_featured),
      is_active: Boolean(p.is_active),
      sort_order: Number(p.sort_order),
      min_price: minPrice,
      max_price: maxPrice,
      sizes,
      created_at: String(p.created_at),
      updated_at: String(p.updated_at),
    };
  });

  if (options.sort === "price_asc") {
    mapped.sort((a, b) => (a.min_price ?? Infinity) - (b.min_price ?? Infinity));
  } else if (options.sort === "price_desc") {
    mapped.sort((a, b) => (b.min_price ?? 0) - (a.min_price ?? 0));
  } else if (options.sort === "name") {
    mapped.sort((a, b) => a.name.localeCompare(b.name));
  }

  return mapped;
}
