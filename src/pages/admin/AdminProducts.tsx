import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  Package,
  Search,
  Copy,
  Loader2,
  Star,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import ImageUploader from "@/components/admin/ImageUploader";
import { apiFetch, formatInr, formatPriceWithGst } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import type { Product } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface PriceFormItem {
  id?: number;
  unit_name: string;
  unit_description: string;
  price: string;
  min_qty: string;
  stock_qty: string;
  is_active: boolean;
}

interface SizeFormItem {
  id?: number;
  size_label: string;
  sku: string;
  is_active: boolean;
  prices: PriceFormItem[];
}

interface ProductFormState {
  name: string;
  short_description: string;
  description: string;
  specifications: string;
  image_url: string;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  sizes: SizeFormItem[];
}

const UNIT_PRESETS = ["Piece", "Bundle", "Kg", "Ton"];

function makeEmptyPrice(unitName = "Kg", price = ""): PriceFormItem {
  return {
    unit_name: unitName,
    unit_description: "",
    price,
    min_qty: "1",
    stock_qty: "",
    is_active: true,
  };
}

function makeEmptySize(label = "", price = ""): SizeFormItem {
  return {
    size_label: label,
    sku: "",
    is_active: true,
    prices: [makeEmptyPrice("Kg", price)],
  };
}

function makeEmptyProduct(): ProductFormState {
  return {
    name: "",
    short_description: "",
    description: "",
    specifications: "",
    image_url: "",
    is_featured: false,
    is_active: true,
    sort_order: 0,
    sizes: [makeEmptySize("Standard")],
  };
}

const AdminProducts = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductFormState>(makeEmptyProduct);
  const [bulkSizesText, setBulkSizesText] = useState("");
  const [bulkPricePerKg, setBulkPricePerKg] = useState("");
  const [saving, setSaving] = useState(false);

  const handleBulkAddSizes = () => {
    const labels = bulkSizesText
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (labels.length === 0) {
      toast({
        title: "Enter Sizes",
        description: "Type comma-separated sizes like 7x3, 7x4, 10x3.",
        variant: "destructive",
      });
      return;
    }
    const existingLabels = new Set(form.sizes.map((s) => s.size_label.trim().toLowerCase()));
    const newSizes = labels
      .filter((lbl) => !existingLabels.has(lbl.toLowerCase()))
      .map((lbl) => makeEmptySize(lbl, bulkPricePerKg.trim()));
    if (newSizes.length === 0) {
      toast({ title: "No New Sizes", description: "All entered sizes are already listed." });
      return;
    }
    setForm((prev) => {
      const cleanedExisting =
        prev.sizes.length === 1 &&
        prev.sizes[0].size_label === "Standard" &&
        prev.sizes[0].prices[0]?.price === ""
          ? []
          : prev.sizes;
      return { ...prev, sizes: [...cleanedExisting, ...newSizes] };
    });
    setBulkSizesText("");
    toast({ title: "Sizes Added", description: `Added ${newSizes.length} size(s) per Kg.` });
  };

  const { data: prodData, isLoading } = useQuery({
    queryKey: ["admin-products"],
    queryFn: () => apiFetch<{ products: Product[] }>("/api/admin/products"),
  });

  const products = prodData?.products ?? [];

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sizes.some((s) => s.size_label.toLowerCase().includes(q))
      );
    });
  }, [products, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(makeEmptyProduct());
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      short_description: p.short_description || "",
      description: p.description || "",
      specifications: p.specifications || "",
      image_url: p.image_url || "",
      is_featured: Boolean(p.is_featured),
      is_active: Boolean(p.is_active),
      sort_order: Number(p.sort_order) || 0,
      sizes:
        p.sizes.length > 0
          ? p.sizes.map((s) => ({
              id: s.id,
              size_label: s.size_label,
              sku: s.sku || "",
              is_active: Boolean(s.is_active),
              prices: s.prices.map((pr) => ({
                id: pr.id,
                unit_name: pr.unit_name,
                unit_description: pr.unit_description || "",
                price: String(pr.price),
                min_qty: String(pr.min_qty),
                stock_qty: pr.stock_qty === null ? "" : String(pr.stock_qty),
                is_active: Boolean(pr.is_active),
              })),
            }))
          : [makeEmptySize("Standard")],
    });
    setModalOpen(true);
  };

  const addSize = () => {
    setForm((prev) => ({
      ...prev,
      sizes: [...prev.sizes, makeEmptySize("")],
    }));
  };

  const removeSize = (idx: number) => {
    if (form.sizes.length <= 1) {
      toast({
        title: "Minimum One Size",
        description: "A product must have at least one size option.",
        variant: "destructive",
      });
      return;
    }
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.filter((_, i) => i !== idx),
    }));
  };

  const updateSizeField = (idx: number, patch: Partial<SizeFormItem>) => {
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const addPriceToSize = (sizeIdx: number, unitName = "") => {
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.map((s, i) =>
        i === sizeIdx
          ? { ...s, prices: [...s.prices, makeEmptyPrice(unitName)] }
          : s
      ),
    }));
  };

  const removePriceFromSize = (sizeIdx: number, priceIdx: number) => {
    const size = form.sizes[sizeIdx];
    if (size.prices.length <= 1) {
      toast({
        title: "Minimum One Unit Price",
        description: "Each size needs at least one quantity unit price.",
        variant: "destructive",
      });
      return;
    }
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.map((s, i) =>
        i === sizeIdx
          ? { ...s, prices: s.prices.filter((_, pi) => pi !== priceIdx) }
          : s
      ),
    }));
  };

  const updatePriceField = (
    sizeIdx: number,
    priceIdx: number,
    patch: Partial<PriceFormItem>
  ) => {
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.map((s, i) =>
        i === sizeIdx
          ? {
              ...s,
              prices: s.prices.map((pr, pi) =>
                pi === priceIdx ? { ...pr, ...patch } : pr
              ),
            }
          : s
      ),
    }));
  };

  const copyFirstSizePricesToAll = () => {
    if (form.sizes.length <= 1) return;
    const templatePrices = form.sizes[0].prices;
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.map((s, i) =>
        i === 0
          ? s
          : {
              ...s,
              prices: templatePrices.map((tp) => ({
                unit_name: tp.unit_name,
                unit_description: tp.unit_description,
                price: tp.price,
                min_qty: tp.min_qty,
                stock_qty: tp.stock_qty,
                is_active: tp.is_active,
              })),
            }
      ),
    }));
    toast({ title: "Copied", description: "First size unit pricing copied to all sizes." });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        short_description: form.short_description.trim() || null,
        description: form.description.trim() || null,
        specifications: form.specifications.trim() || null,
        image_url: form.image_url.trim() || null,
        is_featured: form.is_featured,
        is_active: form.is_active,
        sort_order: Number(form.sort_order) || 0,
        sizes: form.sizes.map((s, sIdx) => ({
          id: s.id,
          size_label: s.size_label.trim(),
          sku: s.sku.trim() || null,
          sort_order: sIdx,
          is_active: s.is_active,
          prices: s.prices.map((pr, pIdx) => ({
            id: pr.id,
            unit_name: pr.unit_name.trim(),
            unit_description: pr.unit_description.trim() || null,
            price: Number(pr.price),
            min_qty: Number(pr.min_qty) || 1,
            stock_qty: pr.stock_qty.trim() === "" ? null : Number(pr.stock_qty),
            sort_order: pIdx,
            is_active: pr.is_active,
          })),
        })),
      };

      if (editingId) {
        await apiFetch(`/api/admin/products/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        toast({ title: "Updated", description: "Product and variants saved." });
      } else {
        await apiFetch("/api/admin/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast({ title: "Created", description: "Product added to catalog." });
      }

      setModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    } catch (err) {
      toast({
        title: "Validation / Save Error",
        description: err instanceof Error ? err.message : "Could not save product.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Delete product "${p.name}" permanently?`)) return;
    try {
      await apiFetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
      toast({ title: "Deleted", description: "Product removed." });
      await queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to delete product.",
        variant: "destructive",
      });
    }
  };

  return (
    <AdminLayout title="Products & Pricing">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products or sizes..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-border bg-card text-sm"
          />
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 shrink-0"
        >
          <Plus size={18} /> Add Product
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 bg-card border border-border rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-10 text-center">
          <Package size={44} className="mx-auto text-primary/70 mb-3" />
          <h2 className="text-lg font-semibold mb-1">No Products Yet</h2>
          <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto">
            Add products with multiple sizes and per-unit pricing (Piece, Bundle, Kg, Ton).
          </p>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium"
          >
            <Plus size={16} /> Add First Product
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="bg-card border border-border rounded-2xl p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex gap-3.5 items-start">
                <div className="w-20 h-20 rounded-xl bg-muted border border-border overflow-hidden shrink-0">
                  <img
                    src={product.image_url || "/placeholder.svg"}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-foreground line-clamp-2">
                      {product.name}
                    </h3>
                    <div className="flex items-center gap-1 shrink-0">
                      {product.is_featured && (
                        <Star size={14} className="fill-primary text-primary" />
                      )}
                      <span
                        className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                          product.is_active
                            ? "bg-green-100 text-green-700"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {product.is_active ? "Active" : "Hidden"}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {product.sizes.map((sz) => (
                      <span
                        key={sz.id}
                        className="text-[11px] bg-secondary px-2 py-0.5 rounded text-foreground/85"
                      >
                        {sz.size_label}:{" "}
                        {sz.prices
                          .map((pr) => `${formatPriceWithGst(pr.price)}/${pr.unit_name}`)
                          .join(" • ")}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
                <span className="text-sm font-bold text-primary">
                  {product.min_price !== null
                    ? `${formatInr(product.min_price)}${
                        product.max_price && product.max_price !== product.min_price
                          ? ` – ${formatInr(product.max_price)}`
                          : ""
                      } + GST`
                    : "No price set"}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => openEdit(product)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-secondary"
                  >
                    <Pencil size={13} /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(product)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-destructive/30 text-destructive text-xs font-medium hover:bg-destructive/10"
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Product + Sizes + Unit Pricing Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-greyhound">
              {editingId ? "Edit Product & Variant Pricing" : "Add Product with Sizes & Unit Pricing"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-6 mt-2">
            {/* Basic Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-1">
                <label className="text-sm font-medium block mb-1">
                  Product Name <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder='e.g. Rectangular TMT Stirrup Ring'
                  className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-background"
                />
              </div>

              <div>
                <label className="text-sm font-medium block mb-1">Sort Order</label>
                <input
                  type="number"
                  min={0}
                  value={form.sort_order}
                  onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) || 0 })}
                  className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-background"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-sm font-medium block mb-1">Short Summary</label>
                <input
                  type="text"
                  maxLength={500}
                  value={form.short_description}
                  onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                  placeholder="Quick tagline shown under product title"
                  className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-background"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-sm font-medium block mb-1">Full Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Detailed product info, usage in beams/columns..."
                  className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-background resize-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-sm font-medium block mb-1">
                  Specifications (one per line)
                </label>
                <textarea
                  rows={2}
                  value={form.specifications}
                  onChange={(e) => setForm({ ...form, specifications: e.target.value })}
                  placeholder={"Grade: Fe 550D TMT Steel\nStandard: IS 2502 Compliant"}
                  className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-background resize-none"
                />
              </div>

              <div className="sm:col-span-2">
                <ImageUploader
                  label="Product Image (Saved to ztoitech.com/svsvr/)"
                  folder="products"
                  value={form.image_url}
                  onChange={(url) => setForm({ ...form, image_url: url })}
                />
              </div>

              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="w-4 h-4 accent-primary"
                />
                Active (Visible in Store)
              </label>

              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                  className="w-4 h-4 accent-primary"
                />
                Featured on Homepage
              </label>
            </div>

            {/* Sizes & Per-Kg Pricing Builder */}
            <div className="border-t border-border pt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    Sizes &amp; Price per Kg (+ GST)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Add each size and its price per Kg. Customers can choose Piece, Kg, or Ton on the product page.
                  </p>
                </div>
                <div className="flex gap-2">
                  {form.sizes.length > 1 && (
                    <button
                      type="button"
                      onClick={copyFirstSizePricesToAll}
                      className="inline-flex items-center gap-1.5 text-xs border border-border px-3 py-1.5 rounded-lg hover:bg-secondary"
                    >
                      <Copy size={13} /> Copy 1st Size Price
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={addSize}
                    className="inline-flex items-center gap-1.5 text-xs bg-primary text-primary-foreground px-3 py-1.5 rounded-lg font-medium"
                  >
                    <Plus size={14} /> Add Size
                  </button>
                </div>
              </div>

              {/* Bulk Quick-Add Sizes Helper */}
              <div className="bg-secondary/40 border border-dashed border-border rounded-xl p-3 flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
                <div className="flex-1">
                  <label className="text-[11px] font-medium text-muted-foreground block mb-1">
                    Quick Add Multiple Sizes (comma separated)
                  </label>
                  <input
                    type="text"
                    value={bulkSizesText}
                    onChange={(e) => setBulkSizesText(e.target.value)}
                    placeholder="e.g. 7x3, 7x4, 10x3, 10x7"
                    className="w-full border border-border rounded-lg px-3 py-1.5 text-xs bg-background"
                  />
                </div>
                <div className="w-full sm:w-32">
                  <label className="text-[11px] font-medium text-muted-foreground block mb-1">
                    Price / Kg (₹)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={bulkPricePerKg}
                    onChange={(e) => setBulkPricePerKg(e.target.value)}
                    placeholder="53.50"
                    className="w-full border border-border rounded-lg px-3 py-1.5 text-xs bg-background"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleBulkAddSizes}
                  className="px-3.5 py-1.5 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 shrink-0"
                >
                  Add Sizes
                </button>
              </div>

              <div className="space-y-3">
                {form.sizes.map((size, sIdx) => (
                  <div
                    key={sIdx}
                    className="border border-border rounded-2xl p-4 bg-secondary/30 space-y-3"
                  >
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="flex-1 min-w-[150px]">
                        <label className="text-xs font-medium text-foreground block mb-1">
                          Size Label <span className="text-destructive">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={size.size_label}
                          onChange={(e) =>
                            updateSizeField(sIdx, { size_label: e.target.value })
                          }
                          placeholder='e.g. 7x3'
                          className="w-full border border-border rounded-xl px-3 py-2 text-sm bg-background"
                        />
                      </div>
                      <div className="w-28">
                        <label className="text-xs font-medium text-foreground block mb-1">
                          SKU (Opt.)
                        </label>
                        <input
                          type="text"
                          value={size.sku}
                          onChange={(e) => updateSizeField(sIdx, { sku: e.target.value })}
                          placeholder="SVR-7X3"
                          className="w-full border border-border rounded-xl px-3 py-2 text-sm bg-background"
                        />
                      </div>
                      <label className="flex items-center gap-1.5 text-xs font-medium pb-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={size.is_active}
                          onChange={(e) =>
                            updateSizeField(sIdx, { is_active: e.target.checked })
                          }
                          className="accent-primary"
                        />
                        Active
                      </label>
                      {form.sizes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSize(sIdx)}
                          className="text-destructive hover:bg-destructive/10 p-2 rounded-lg mb-0.5"
                          title="Remove size"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>

                    {/* Per-Kg Price Rows */}
                    <div className="space-y-2">
                      {size.prices.map((pr, pIdx) => (
                        <div
                          key={pIdx}
                          className="bg-card border border-border rounded-xl p-3 grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end"
                        >
                          <div className="col-span-1 sm:col-span-3">
                            <label className="text-[11px] text-muted-foreground block mb-1">
                              Rate Unit *
                            </label>
                            <input
                              type="text"
                              required
                              value={pr.unit_name}
                              onChange={(e) =>
                                updatePriceField(sIdx, pIdx, { unit_name: e.target.value })
                              }
                              placeholder="Kg"
                              className="w-full border border-border rounded-lg px-2.5 py-1.5 text-xs bg-background"
                            />
                          </div>

                          <div className="col-span-1 sm:col-span-3">
                            <label className="text-[11px] text-muted-foreground block mb-1">
                              Price per {pr.unit_name || "Kg"} (₹ + GST) *
                            </label>
                            <input
                              type="number"
                              required
                              min="0.01"
                              step="0.01"
                              value={pr.price}
                              onChange={(e) =>
                                updatePriceField(sIdx, pIdx, { price: e.target.value })
                              }
                              placeholder="53.50"
                              className="w-full border border-border rounded-lg px-2.5 py-1.5 text-xs bg-background font-semibold"
                            />
                          </div>

                          <div className="col-span-1 sm:col-span-2">
                            <label className="text-[11px] text-muted-foreground block mb-1">
                              Min Qty
                            </label>
                            <input
                              type="number"
                              min="0.01"
                              step="any"
                              value={pr.min_qty}
                              onChange={(e) =>
                                updatePriceField(sIdx, pIdx, { min_qty: e.target.value })
                              }
                              className="w-full border border-border rounded-lg px-2.5 py-1.5 text-xs bg-background"
                            />
                          </div>

                          <div className="col-span-1 sm:col-span-3">
                            <label className="text-[11px] text-muted-foreground block mb-1">
                              Stock (blank = ∞)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={pr.stock_qty}
                              onChange={(e) =>
                                updatePriceField(sIdx, pIdx, { stock_qty: e.target.value })
                              }
                              placeholder="∞"
                              className="w-full border border-border rounded-lg px-2.5 py-1.5 text-xs bg-background"
                            />
                          </div>

                          <div className="col-span-2 sm:col-span-1 flex items-center justify-end">
                            {size.prices.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removePriceFromSize(sIdx, pIdx)}
                                className="text-destructive hover:bg-destructive/10 p-1.5 rounded-lg"
                                title="Remove price row"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-border sticky bottom-0 bg-card pb-1">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-border text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {editingId ? "Save Changes" : "Create Product"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminProducts;
