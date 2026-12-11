import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required").max(64),
  password: z.string().min(1, "Password is required").max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(128),
});

export const unitPriceInputSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  unit_name: z.string().trim().min(1, "Unit name is required").max(60),
  unit_description: z.string().trim().max(160).optional().nullable(),
  price: z.coerce.number().positive("Price must be greater than 0").max(99999999),
  min_qty: z.coerce.number().positive("Minimum qty must be > 0").max(99999).default(1),
  stock_qty: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().min(0).max(99999999).nullable()
  ).optional(),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_active: z.boolean().default(true),
});

export const sizeInputSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  size_label: z.string().trim().min(1, "Size label is required").max(100),
  sku: z.string().trim().max(80).optional().nullable(),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_active: z.boolean().default(true),
  prices: z.array(unitPriceInputSchema).min(1, "Each size must have at least one unit price"),
});

export const productSchema = z.object({
  name: z.string().trim().min(1, "Product name is required").max(200),
  short_description: z.string().trim().max(500).optional().nullable(),
  description: z.string().trim().max(5000).optional().nullable(),
  specifications: z.string().trim().max(3000).optional().nullable(),
  image_url: z.string().trim().max(500).optional().nullable(),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  sizes: z.array(sizeInputSchema).min(1, "Add at least one size with unit pricing"),
});

export const gallerySchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  caption: z.string().trim().max(500).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  image_url: z.string().trim().min(1, "Image URL is required").max(500),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_active: z.boolean().default(true),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  phone: z
    .string()
    .trim()
    .min(7, "Valid phone number is required")
    .max(30)
    .regex(/^[0-9+\-\s()]{7,30}$/, "Invalid phone number format"),
  email: z
    .union([z.string().trim().email("Invalid email address").max(191), z.literal(""), z.null()])
    .optional(),
  subject: z.string().trim().max(200).optional().nullable(),
  message: z.string().trim().min(2, "Message is required").max(2500),
});

export const createOrderSchema = z.object({
  customer_name: z.string().trim().min(2, "Full name is required").max(120),
  customer_phone: z
    .string()
    .trim()
    .min(7, "Valid phone number is required")
    .max(30)
    .regex(/^[0-9+\-\s()]{7,30}$/, "Invalid phone number format"),
  customer_email: z
    .union([z.string().trim().email("Invalid email address").max(191), z.literal(""), z.null()])
    .optional(),
  address_line1: z.string().trim().max(300).optional().default(""),
  address_line2: z.string().trim().max(300).optional().nullable(),
  city: z.string().trim().min(2, "Area / City is required").max(200),
  state: z.string().trim().max(100).optional().default(""),
  pincode: z.string().trim().max(20).optional().default(""),
  notes: z.string().trim().max(1000).optional().nullable(),
  items: z
    .array(
      z.object({
        product_id: z.coerce.number().int().positive(),
        size_id: z.coerce.number().int().positive(),
        price_id: z.coerce.number().int().positive(),
        order_unit: z.string().trim().min(1).max(60).optional(),
        custom_size: z.string().trim().min(1).max(100).optional().nullable(),
        quantity: z.coerce.number().positive().max(100000),
      })
    )
    .min(1, "Cart cannot be empty")
    .max(50),
});

export const adminUpdateOrderSchema = z.object({
  order_status: z
    .enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"])
    .optional(),
  admin_notes: z.string().trim().max(2000).optional().nullable(),
});

export const adminUpdateContactSchema = z.object({
  status: z.enum(["new", "read", "replied", "archived"]).optional(),
  admin_notes: z.string().trim().max(2000).optional().nullable(),
});
