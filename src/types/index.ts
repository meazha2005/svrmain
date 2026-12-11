export interface ProductPrice {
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

export interface ProductSize {
  id: number;
  product_id: number;
  size_label: string;
  sku: string | null;
  sort_order: number;
  is_active: boolean;
  prices: ProductPrice[];
}

export interface Product {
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
  sizes: ProductSize[];
  created_at: string;
  updated_at: string;
}

export interface GalleryItem {
  id: number;
  title: string;
  caption: string | null;
  category: string | null;
  image_url: string;
  sort_order: number;
  is_active: boolean | number;
  created_at: string;
}

export interface CartItem {
  productId: number;
  productSlug: string;
  productName: string;
  imageUrl: string | null;
  sizeId: number;
  sizeLabel: string;
  customSize?: string;
  priceId: number;
  unitName: string; // Customer's chosen order unit: Piece | Kg | Ton
  priceUnit: string; // Product's listed rate unit: Kg
  unitDescription: string | null;
  unitPrice: number;
  minQty: number;
  stockQty: number | null;
  quantity: number;
}

export interface OrderItemRecord {
  id?: number;
  product_id?: number | null;
  product_name: string;
  size_label: string;
  unit_name: string;
  price_unit?: string;
  unit_price: number;
  quantity: number;
}

export interface OrderRecord {
  id?: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  pincode: string;
  notes: string | null;
  order_status: "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
  admin_notes?: string | null;
  items_count?: number;
  created_at: string;
  updated_at?: string;
}

export interface ContactInquiry {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  subject: string | null;
  message: string;
  status: "new" | "read" | "replied" | "archived";
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  id: number;
  username: string;
  email: string | null;
  role: "admin";
}
