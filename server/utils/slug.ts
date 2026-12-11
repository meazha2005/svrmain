import { RowDataPacket } from "mysql2/promise";
import { query } from "../config/db.js";

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/["']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "item";
}

export async function generateUniqueSlug(
  table: "svsvr_products",
  name: string,
  excludeId?: number
): Promise<string> {
  const base = slugify(name).slice(0, 180);
  let candidate = base;
  let counter = 1;

  while (true) {
    const rows = excludeId
      ? await query<RowDataPacket[]>(
          `SELECT id FROM ${table} WHERE slug = ? AND id != ? LIMIT 1`,
          [candidate, excludeId]
        )
      : await query<RowDataPacket[]>(
          `SELECT id FROM ${table} WHERE slug = ? LIMIT 1`,
          [candidate]
        );

    if (rows.length === 0) {
      return candidate;
    }
    counter += 1;
    candidate = `${base}-${counter}`;
  }
}
