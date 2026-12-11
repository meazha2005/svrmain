import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ShoppingCart,
  Plus,
  Minus,
  CheckCircle2,
  MessageCircle,
  Zap,
  Check,
  X,
  Ruler,
} from "lucide-react";
import Layout from "@/components/Layout";
import AnimatedSection from "@/components/AnimatedSection";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/hooks/use-toast";
import { apiFetch, formatPriceWithGst } from "@/lib/api";
import type { CartItem, Product, ProductPrice, ProductSize } from "@/types";

const ORDER_UNITS = ["Piece", "Kg", "Ton"] as const;
const CUSTOM_SIZE_INCREMENT = 2;

interface SizeSelectionState {
  priceId: number;
  orderUnit: string;
  quantity: number;
}

interface CustomSizeEntry {
  uid: string;
  sizeText: string;
  orderUnit: string;
  quantity: number;
}

function makeCustomUid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getBasePriceForSize(size: ProductSize): ProductPrice | null {
  if (size.prices.length === 0) return null;
  return (
    size.prices.find((p) => p.unit_name.toLowerCase() === "kg") ??
    size.prices[0]
  );
}

function getDefaultSelectionForSize(
  size: ProductSize,
  preferredOrderUnit?: string
): SizeSelectionState | null {
  const basePrice = getBasePriceForSize(size);
  if (!basePrice) return null;
  const orderUnit = preferredOrderUnit || basePrice.unit_name || "Kg";
  return {
    priceId: basePrice.id,
    orderUnit,
    quantity: orderUnit.toLowerCase() === basePrice.unit_name.toLowerCase() ? basePrice.min_qty || 1 : 1,
  };
}

function clampQty(
  qty: number,
  price: ProductPrice,
  orderUnit: string,
  isCustom = false
): number {
  const sameUnit = !isCustom && orderUnit.toLowerCase() === price.unit_name.toLowerCase();
  const min = sameUnit ? price.min_qty || 1 : 1;
  const max = sameUnit && price.stock_qty !== null ? price.stock_qty : Infinity;
  const rounded = Math.round((Number.isNaN(qty) ? min : qty) * 100) / 100;
  if (max <= 0) return min;
  return Math.min(max, Math.max(min, rounded));
}

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addManyToCart } = useCart();
  const { toast } = useToast();
  const customInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const { data, isLoading, error } = useQuery({
    queryKey: ["public-product-detail", id],
    queryFn: () =>
      apiFetch<{ product: Product; relatedProducts: Product[] }>(
        `/api/products/${encodeURIComponent(id || "")}`
      ),
    enabled: Boolean(id),
  });

  const product = data?.product;
  const relatedProducts = data?.relatedProducts ?? [];

  const [selectedSizeIds, setSelectedSizeIds] = useState<number[]>([]);
  const [sizeSelections, setSizeSelections] = useState<Record<number, SizeSelectionState>>({});
  const [customEntries, setCustomEntries] = useState<CustomSizeEntry[]>([]);

  useEffect(() => {
    if (product && product.sizes.length > 0) {
      const firstSize = product.sizes[0];
      setSelectedSizeIds([firstSize.id]);
      const initSel = getDefaultSelectionForSize(firstSize);
      setSizeSelections(initSel ? { [firstSize.id]: initSel } : {});
      setCustomEntries([]);
    } else {
      setSelectedSizeIds([]);
      setSizeSelections({});
      setCustomEntries([]);
    }
  }, [product?.id]);

  const selectedSizes = useMemo(() => {
    if (!product) return [];
    const idSet = new Set(selectedSizeIds);
    return product.sizes.filter((s) => idSet.has(s.id));
  }, [product, selectedSizeIds]);

  const fallbackSize = product?.sizes[0] ?? null;
  const fallbackBasePrice = fallbackSize ? getBasePriceForSize(fallbackSize) : null;
  const customPerKgPrice = fallbackBasePrice
    ? Math.round((fallbackBasePrice.price + CUSTOM_SIZE_INCREMENT) * 100) / 100
    : null;

  const primarySize = selectedSizes[0] ?? fallbackSize;
  const primaryBasePrice = primarySize ? getBasePriceForSize(primarySize) : null;
  const primaryOrderUnit =
    selectedSizes.length === 0 && customEntries.length > 0
      ? customEntries[0].orderUnit
      : (primarySize && sizeSelections[primarySize.id]?.orderUnit) ||
        primaryBasePrice?.unit_name ||
        "Kg";

  const customSelected = customEntries.length > 0;
  const totalSelectedCount = selectedSizes.length + customEntries.length;
  const isMultiSelection = totalSelectedCount > 1;
  const isSingleCustomOnly = customEntries.length === 1 && selectedSizes.length === 0;

  const toggleSize = (size: ProductSize) => {
    setSelectedSizeIds((prev) => {
      const exists = prev.includes(size.id);
      if (exists) {
        if (prev.length <= 1 && customEntries.length === 0) return prev;
        return prev.filter((sid) => sid !== size.id);
      }

      const firstSelSize = product?.sizes.find((s) => s.id === prev[0]);
      const preferredOrderUnit = firstSelSize
        ? sizeSelections[firstSelSize.id]?.orderUnit
        : customEntries[0]?.orderUnit;

      setSizeSelections((curr) => {
        if (curr[size.id]) return curr;
        const def = getDefaultSelectionForSize(size, preferredOrderUnit);
        return def ? { ...curr, [size.id]: def } : curr;
      });

      return [...prev, size.id];
    });
  };

  const addCustomEntry = () => {
    const firstSelSize = product?.sizes.find((s) => s.id === selectedSizeIds[0]);
    const preferredUnit =
      (firstSelSize && sizeSelections[firstSelSize.id]?.orderUnit) ||
      customEntries[0]?.orderUnit ||
      fallbackBasePrice?.unit_name ||
      "Kg";
    const uid = makeCustomUid();
    setCustomEntries((prev) => [
      ...prev,
      { uid, sizeText: "", orderUnit: preferredUnit, quantity: 1 },
    ]);
    setTimeout(() => customInputRefs.current[uid]?.focus(), 50);
  };

  const toggleCustomPill = () => {
    if (customEntries.length === 0) {
      addCustomEntry();
      return;
    }
    if (selectedSizeIds.length === 0) {
      return;
    }
    setCustomEntries([]);
  };

  const removeCustomEntry = (uid: string) => {
    setCustomEntries((prev) => {
      if (prev.length <= 1 && selectedSizeIds.length === 0) {
        return prev;
      }
      return prev.filter((e) => e.uid !== uid);
    });
  };

  const updateCustomEntry = (uid: string, patch: Partial<CustomSizeEntry>) => {
    setCustomEntries((prev) => prev.map((e) => (e.uid === uid ? { ...e, ...patch } : e)));
  };

  const adjustCustomEntryQty = (uid: string, delta: number) => {
    setCustomEntries((prev) =>
      prev.map((e) => {
        if (e.uid !== uid) return e;
        const next = Math.round((e.quantity + delta) * 100) / 100;
        return { ...e, quantity: Math.max(1, next) };
      })
    );
  };

  const normalizeCustomEntryQty = (uid: string) => {
    setCustomEntries((prev) =>
      prev.map((e) => {
        if (e.uid !== uid) return e;
        const rounded = Math.round((Number.isNaN(e.quantity) ? 1 : e.quantity) * 100) / 100;
        return { ...e, quantity: Math.max(1, rounded) };
      })
    );
  };

  const selectAllSizes = () => {
    if (!product) return;
    const allIds = product.sizes.map((s) => s.id);
    const firstSelSize = product.sizes.find((s) => s.id === selectedSizeIds[0]);
    const preferredOrderUnit = firstSelSize ? sizeSelections[firstSelSize.id]?.orderUnit : undefined;

    setSelectedSizeIds(allIds);
    setSizeSelections((curr) => {
      const next = { ...curr };
      for (const sz of product.sizes) {
        if (!next[sz.id]) {
          const def = getDefaultSelectionForSize(sz, preferredOrderUnit);
          if (def) next[sz.id] = def;
        }
      }
      return next;
    });
  };

  const selectOrderUnitForSize = (size: ProductSize, unit: string) => {
    const basePrice = getBasePriceForSize(size);
    if (!basePrice) return;
    const matchingPriceRow =
      size.prices.find((p) => p.unit_name.toLowerCase() === unit.toLowerCase()) ?? basePrice;

    setSizeSelections((prev) => {
      const currQty = prev[size.id]?.quantity ?? 1;
      return {
        ...prev,
        [size.id]: {
          priceId: matchingPriceRow.id,
          orderUnit: unit,
          quantity: clampQty(currQty, matchingPriceRow, unit),
        },
      };
    });
  };

  const applyUnitToAllSelected = (unit: string) => {
    for (const sz of selectedSizes) {
      selectOrderUnitForSize(sz, unit);
    }
    if (customEntries.length > 0) {
      setCustomEntries((prev) => prev.map((e) => ({ ...e, orderUnit: unit })));
    }
  };

  const adjustSizeQty = (size: ProductSize, price: ProductPrice, orderUnit: string, delta: number) => {
    setSizeSelections((prev) => {
      const curr = prev[size.id] ?? { priceId: price.id, orderUnit, quantity: 1 };
      const nextQty = clampQty(curr.quantity + delta, price, orderUnit);
      return {
        ...prev,
        [size.id]: { priceId: price.id, orderUnit, quantity: nextQty },
      };
    });
  };

  const setSizeQtyInput = (size: ProductSize, price: ProductPrice, orderUnit: string, rawVal: string) => {
    const parsed = Number(rawVal);
    if (Number.isNaN(parsed)) return;
    setSizeSelections((prev) => ({
      ...prev,
      [size.id]: { priceId: price.id, orderUnit, quantity: parsed },
    }));
  };

  const normalizeSizeQty = (size: ProductSize, price: ProductPrice, orderUnit: string) => {
    setSizeSelections((prev) => {
      const curr = prev[size.id];
      if (!curr) return prev;
      return {
        ...prev,
        [size.id]: { ...curr, quantity: clampQty(curr.quantity, price, orderUnit) },
      };
    });
  };

  const resolvedCartCandidates = useMemo(() => {
    if (!product) return [];
    const list: Array<{
      size: ProductSize;
      price: ProductPrice;
      orderUnit: string;
      quantity: number;
      outOfStock: boolean;
    }> = [];
    for (const sz of selectedSizes) {
      const sel = sizeSelections[sz.id];
      const basePrice = getBasePriceForSize(sz);
      if (!basePrice) continue;
      const pr = sz.prices.find((p) => p.id === sel?.priceId) ?? basePrice;
      const orderUnit = sel?.orderUnit || pr.unit_name || "Kg";
      const sameUnit = orderUnit.toLowerCase() === pr.unit_name.toLowerCase();
      const outOfStock = sameUnit && pr.stock_qty !== null && pr.stock_qty <= 0;
      const qty = clampQty(sel?.quantity ?? 1, pr, orderUnit);
      list.push({ size: sz, price: pr, orderUnit, quantity: qty, outOfStock });
    }
    return list;
  }, [product, selectedSizes, sizeSelections]);

  const availableCandidates = resolvedCartCandidates.filter((c) => !c.outOfStock);
  const allStandardOutOfStock =
    selectedSizes.length > 0 && customEntries.length === 0 && availableCandidates.length === 0;

  const handleAddSelectedToCart = (redirectToCheckout = false) => {
    if (!product) return;

    const emptyCustom = customEntries.find((e) => !e.sizeText.trim());
    if (emptyCustom) {
      toast({
        title: "Enter Custom Size",
        description: "Please fill in all custom size fields or remove empty ones.",
        variant: "destructive",
      });
      customInputRefs.current[emptyCustom.uid]?.focus();
      return;
    }

    const cartItems: CartItem[] = availableCandidates.map(
      ({ size, price, orderUnit, quantity }) => ({
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        imageUrl: product.image_url,
        sizeId: size.id,
        sizeLabel: size.size_label,
        priceId: price.id,
        unitName: orderUnit,
        priceUnit: price.unit_name,
        unitDescription: price.unit_description,
        unitPrice: price.price,
        minQty: price.min_qty,
        stockQty: price.stock_qty,
        quantity,
      })
    );

    if (customEntries.length > 0 && fallbackSize && fallbackBasePrice && customPerKgPrice !== null) {
      const normalizedEntries = customEntries.map((entry) => {
        const finalQty = Math.max(
          1,
          Math.round((Number.isNaN(entry.quantity) ? 1 : entry.quantity) * 100) / 100
        );
        const cleanedCustom = entry.sizeText.trim();
        cartItems.push({
          productId: product.id,
          productSlug: product.slug,
          productName: product.name,
          imageUrl: product.image_url,
          sizeId: fallbackSize.id,
          sizeLabel: cleanedCustom.toLowerCase().startsWith("custom:")
            ? cleanedCustom
            : `Custom: ${cleanedCustom}`,
          customSize: cleanedCustom,
          priceId: fallbackBasePrice.id,
          unitName: entry.orderUnit,
          priceUnit: fallbackBasePrice.unit_name,
          unitDescription: fallbackBasePrice.unit_description,
          unitPrice: customPerKgPrice,
          minQty: 1,
          stockQty: null,
          quantity: finalQty,
        });
        return { ...entry, quantity: finalQty };
      });
      setCustomEntries(normalizedEntries);
    }

    if (cartItems.length === 0) {
      toast({
        title: "Unavailable",
        description: "Please select at least one available size.",
        variant: "destructive",
      });
      return;
    }

    setSizeSelections((prev) => {
      const next = { ...prev };
      for (const c of availableCandidates) {
        next[c.size.id] = {
          priceId: c.price.id,
          orderUnit: c.orderUnit,
          quantity: c.quantity,
        };
      }
      return next;
    });

    addManyToCart(cartItems);

    if (cartItems.length === 1) {
      const single = cartItems[0];
      toast({
        title: "Added to cart",
        description: `${product.name} (${single.sizeLabel}, ${single.quantity} × ${single.unitName}) added.`,
      });
    } else {
      toast({
        title: `Added ${cartItems.length} sizes to cart`,
        description: cartItems.map((i) => `${i.sizeLabel} (${i.quantity} ${i.unitName})`).join(", "),
      });
    }

    if (redirectToCheckout) {
      navigate("/checkout");
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-pulse">
            <div className="aspect-square bg-muted rounded-2xl" />
            <div className="space-y-4">
              <div className="h-8 bg-muted rounded w-3/4" />
              <div className="h-5 bg-muted rounded w-1/3" />
              <div className="h-24 bg-muted rounded" />
              <div className="h-12 bg-muted rounded w-1/2" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !product) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-28 text-center">
          <h1 className="text-3xl font-greyhound text-foreground mb-4">Product Not Found</h1>
          <Link to="/products" className="text-primary hover:underline font-medium">
            ← Back to Products
          </Link>
        </div>
      </Layout>
    );
  }

  const totalActionCount = availableCandidates.length + customEntries.length;

  const whatsappSummaryLines = [
    ...resolvedCartCandidates.map(
      (c) => `• Size: ${c.size.size_label} - ${c.quantity} × ${c.orderUnit}`
    ),
    ...customEntries.map(
      (e) =>
        `• Custom Size: ${e.sizeText.trim() || "(to specify)"} - ${e.quantity} × ${e.orderUnit}`
    ),
  ];

  const whatsappText = encodeURIComponent(
    `Hello Sri Vinayaga Rings, I am interested in:\nProduct: ${product.name}\n${whatsappSummaryLines.join(
      "\n"
    )}\nPlease share availability & dispatch details.`
  );

  const renderCustomCard = (entry: CustomSizeEntry, idx: number, showHeader = true) => {
    if (!fallbackBasePrice || customPerKgPrice === null) return null;
    const step = entry.orderUnit.toLowerCase().match(/kg|ton/) ? 0.5 : 1;
    const canRemove = customEntries.length > 1 || selectedSizes.length > 0;

    return (
      <div
        key={entry.uid}
        className="bg-primary/5 border border-primary/35 rounded-xl p-3.5 space-y-3"
      >
        {showHeader && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="bg-primary text-primary-foreground text-xs font-bold px-2.5 py-1 rounded-lg">
                Custom {customEntries.length > 1 ? `#${idx + 1}` : ""}
              </span>
              <span className="text-xs sm:text-sm font-bold text-primary truncate">
                {formatPriceWithGst(customPerKgPrice)} / {fallbackBasePrice.unit_name} (+₹
                {CUSTOM_SIZE_INCREMENT} custom)
              </span>
            </div>
            {canRemove && (
              <button
                type="button"
                onClick={() => removeCustomEntry(entry.uid)}
                aria-label="Remove custom size"
                className="p-1 text-muted-foreground hover:text-destructive rounded-md"
              >
                <X size={16} />
              </button>
            )}
          </div>
        )}

        <input
          ref={(el) => {
            customInputRefs.current[entry.uid] = el;
          }}
          type="text"
          maxLength={100}
          value={entry.sizeText}
          onChange={(e) => updateCustomEntry(entry.uid, { sizeText: e.target.value })}
          placeholder='Enter custom size (e.g. 11x5 or 9x4)'
          className="w-full border border-border rounded-lg px-3 py-2 text-xs sm:text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5">
            {ORDER_UNITS.map((u) => {
              const active = entry.orderUnit.toLowerCase() === u.toLowerCase();
              return (
                <button
                  key={u}
                  type="button"
                  onClick={() => updateCustomEntry(entry.uid, { orderUnit: u })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-primary/40"
                  }`}
                >
                  {u}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => adjustCustomEntryQty(entry.uid, -step)}
              aria-label="Decrease quantity"
              className="w-8 h-8 rounded-lg bg-card border border-border flex items-center justify-center hover:border-primary"
            >
              <Minus size={14} />
            </button>
            <input
              type="number"
              min={1}
              step="any"
              value={entry.quantity}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                if (!Number.isNaN(parsed)) {
                  updateCustomEntry(entry.uid, { quantity: parsed });
                }
              }}
              onBlur={() => normalizeCustomEntryQty(entry.uid)}
              className="w-16 h-8 text-center rounded-lg border border-border bg-card font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              type="button"
              onClick={() => adjustCustomEntryQty(entry.uid, step)}
              aria-label="Increase quantity"
              className="w-8 h-8 rounded-lg bg-card border border-border flex items-center justify-center hover:border-primary"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Layout>
      <section className="py-6 sm:py-12 bg-background pb-28 md:pb-12">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground mb-5 sm:mb-8">
            <Link
              to="/products"
              className="inline-flex items-center gap-1 hover:text-primary transition-colors"
            >
              <ArrowLeft size={16} /> Back to Products
            </Link>
          </div>

          <AnimatedSection>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
              {/* Product Image */}
              <div className="aspect-square bg-muted rounded-2xl overflow-hidden border border-border lg:sticky lg:top-24">
                <img
                  src={product.image_url || "/placeholder.svg"}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Variant Selection & Order Controls */}
              <div className="flex flex-col">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-greyhound text-foreground mb-3">
                  {product.name}
                </h1>

                {primaryBasePrice && (
                  <div className="flex items-baseline gap-2 mb-4">
                    <span className="text-2xl sm:text-3xl font-bold text-primary">
                      {selectedSizes.length === 0 && customPerKgPrice !== null
                        ? formatPriceWithGst(customPerKgPrice)
                        : formatPriceWithGst(primaryBasePrice.price)}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      per {primaryBasePrice.unit_name}
                      {selectedSizes.length === 0 && customSelected
                        ? ` (Custom +₹${CUSTOM_SIZE_INCREMENT})`
                        : isMultiSelection && primarySize
                        ? ` (${primarySize.size_label})`
                        : ""}
                    </span>
                  </div>
                )}

                {(product.short_description || product.description) && (
                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-6">
                    {product.short_description || product.description}
                  </p>
                )}

                {/* Step 1: Multi-Select Sizes + Custom Size */}
                {product.sizes.length > 0 && (
                  <div className="mb-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          1. Select Size
                        </span>
                        <span className="text-xs text-muted-foreground">
                          (Select one or more • {totalSelectedCount} selected)
                        </span>
                      </div>
                      {product.sizes.length > 1 && (
                        <div>
                          {selectedSizes.length < product.sizes.length ? (
                            <button
                              type="button"
                              onClick={selectAllSizes}
                              className="text-xs text-primary font-medium hover:underline"
                            >
                              Select All
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                const first = product.sizes[0];
                                setSelectedSizeIds([first.id]);
                                setCustomEntries([]);
                              }}
                              className="text-xs text-muted-foreground hover:text-primary font-medium"
                            >
                              Reset to 1
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {product.sizes.map((sz) => {
                        const selected = selectedSizeIds.includes(sz.id);
                        return (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => toggleSize(sz)}
                            aria-pressed={selected}
                            className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-all inline-flex items-center gap-1.5 ${
                              selected
                                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                : "border-border bg-card text-foreground hover:border-primary/50"
                            }`}
                          >
                            {selected && <Check size={14} strokeWidth={2.5} />}
                            <span>{sz.size_label}</span>
                          </button>
                        );
                      })}

                      {/* Universal Custom Size Pill */}
                      <button
                        type="button"
                        onClick={toggleCustomPill}
                        aria-pressed={customSelected}
                        className={`px-3.5 py-2 rounded-xl text-sm font-medium border transition-all inline-flex items-center gap-1.5 ${
                          customSelected
                            ? "border-primary bg-primary text-primary-foreground shadow-sm"
                            : "border-dashed border-primary/60 bg-primary/5 text-primary hover:bg-primary/10"
                        }`}
                      >
                        {customSelected ? <Check size={14} strokeWidth={2.5} /> : <Ruler size={14} />}
                        <span>
                          Custom{customEntries.length > 1 ? ` (${customEntries.length})` : ""}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Single Standard Size Mode */}
                {!isMultiSelection && !isSingleCustomOnly && primarySize && primaryBasePrice && (
                  <>
                    <div className="mb-6">
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="text-sm font-semibold text-foreground">
                          2. Select Order Type (Piece / Kg / Ton)
                        </span>
                        {primarySize.sku && (
                          <span className="text-xs text-muted-foreground">
                            SKU: {primarySize.sku}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2.5">
                        {ORDER_UNITS.map((unit) => {
                          const selected =
                            primaryOrderUnit.toLowerCase() === unit.toLowerCase();
                          return (
                            <button
                              key={unit}
                              type="button"
                              onClick={() => selectOrderUnitForSize(primarySize, unit)}
                              className={`py-3 px-3 rounded-xl border text-center font-semibold text-sm transition-all ${
                                selected
                                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                  : "border-border bg-card text-foreground hover:border-primary/50"
                              }`}
                            >
                              {unit}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mb-6 bg-secondary/60 border border-border rounded-xl p-4">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <span className="text-xs text-muted-foreground block">
                            Quantity ({primaryOrderUnit})
                          </span>
                          <div className="flex items-center gap-2 mt-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                adjustSizeQty(
                                  primarySize,
                                  primaryBasePrice,
                                  primaryOrderUnit,
                                  primaryOrderUnit.toLowerCase().match(/kg|ton/) ? -0.5 : -1
                                )
                              }
                              aria-label="Decrease quantity"
                              className="w-10 h-10 rounded-lg bg-card border border-border flex items-center justify-center hover:border-primary transition-colors"
                            >
                              <Minus size={16} />
                            </button>
                            <input
                              type="number"
                              min={1}
                              step="any"
                              value={sizeSelections[primarySize.id]?.quantity ?? 1}
                              onChange={(e) =>
                                setSizeQtyInput(
                                  primarySize,
                                  primaryBasePrice,
                                  primaryOrderUnit,
                                  e.target.value
                                )
                              }
                              onBlur={() =>
                                normalizeSizeQty(primarySize, primaryBasePrice, primaryOrderUnit)
                              }
                              className="w-20 h-10 text-center rounded-lg border border-border bg-card font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                adjustSizeQty(
                                  primarySize,
                                  primaryBasePrice,
                                  primaryOrderUnit,
                                  primaryOrderUnit.toLowerCase().match(/kg|ton/) ? 0.5 : 1
                                )
                              }
                              aria-label="Increase quantity"
                              className="w-10 h-10 rounded-lg bg-card border border-border flex items-center justify-center hover:border-primary transition-colors"
                            >
                              <Plus size={16} />
                            </button>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-muted-foreground block">
                            Listed Rate
                          </span>
                          <span className="text-lg sm:text-xl font-bold text-primary">
                            {formatPriceWithGst(primaryBasePrice.price)} / {primaryBasePrice.unit_name}
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Single Custom Size Only Mode */}
                {isSingleCustomOnly && fallbackBasePrice && customPerKgPrice !== null && (
                  <div className="mb-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        2. Enter Custom Size (+₹{CUSTOM_SIZE_INCREMENT}/{fallbackBasePrice.unit_name})
                      </span>
                      <button
                        type="button"
                        onClick={addCustomEntry}
                        className="inline-flex items-center gap-1 text-xs text-primary font-semibold hover:underline"
                      >
                        <Plus size={14} /> Add Another Custom Size
                      </button>
                    </div>
                    {renderCustomCard(customEntries[0], 0, true)}
                  </div>
                )}

                {/* Multi-Selection Mode (Multiple Standard and/or Multiple Custom Sizes) */}
                {isMultiSelection && (
                  <div className="mb-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        2. Choose Piece / Kg / Ton &amp; Quantity ({totalSelectedCount} sizes)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-muted-foreground">Set all:</span>
                        {ORDER_UNITS.map((u) => (
                          <button
                            key={u}
                            type="button"
                            onClick={() => applyUnitToAllSelected(u)}
                            className="text-[11px] px-2.5 py-1 rounded-full border border-border bg-card hover:border-primary hover:text-primary font-medium"
                          >
                            {u}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      {selectedSizes.map((sz) => {
                        const basePr = getBasePriceForSize(sz);
                        if (!basePr) return null;
                        const sel = sizeSelections[sz.id];
                        const orderUnit = sel?.orderUnit || basePr.unit_name || "Kg";
                        const pr = sz.prices.find((p) => p.id === sel?.priceId) ?? basePr;
                        const step = orderUnit.toLowerCase().match(/kg|ton/) ? 0.5 : 1;
                        const qty = sel?.quantity ?? 1;

                        return (
                          <div
                            key={sz.id}
                            className="bg-secondary/45 border border-border rounded-xl p-3.5 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="bg-primary text-primary-foreground text-xs font-bold px-2.5 py-1 rounded-lg">
                                  {sz.size_label}
                                </span>
                                <span className="text-xs sm:text-sm font-bold text-primary truncate">
                                  {formatPriceWithGst(pr.price)} / {pr.unit_name}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleSize(sz)}
                                aria-label={`Remove size ${sz.size_label}`}
                                className="p-1 text-muted-foreground hover:text-destructive rounded-md"
                              >
                                <X size={16} />
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex gap-1.5">
                                {ORDER_UNITS.map((u) => {
                                  const active = orderUnit.toLowerCase() === u.toLowerCase();
                                  return (
                                    <button
                                      key={u}
                                      type="button"
                                      onClick={() => selectOrderUnitForSize(sz, u)}
                                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                                        active
                                          ? "border-primary bg-primary text-primary-foreground"
                                          : "border-border bg-card text-foreground hover:border-primary/40"
                                      }`}
                                    >
                                      {u}
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => adjustSizeQty(sz, pr, orderUnit, -step)}
                                  aria-label="Decrease quantity"
                                  className="w-8 h-8 rounded-lg bg-card border border-border flex items-center justify-center hover:border-primary"
                                >
                                  <Minus size={14} />
                                </button>
                                <input
                                  type="number"
                                  min={1}
                                  step="any"
                                  value={qty}
                                  onChange={(e) =>
                                    setSizeQtyInput(sz, pr, orderUnit, e.target.value)
                                  }
                                  onBlur={() => normalizeSizeQty(sz, pr, orderUnit)}
                                  className="w-16 h-8 text-center rounded-lg border border-border bg-card font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
                                />
                                <button
                                  type="button"
                                  onClick={() => adjustSizeQty(sz, pr, orderUnit, step)}
                                  aria-label="Increase quantity"
                                  className="w-8 h-8 rounded-lg bg-card border border-border flex items-center justify-center hover:border-primary"
                                >
                                  <Plus size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {customEntries.map((entry, idx) => renderCustomCard(entry, idx, true))}

                      {customSelected && (
                        <button
                          type="button"
                          onClick={addCustomEntry}
                          className="w-full py-2.5 rounded-xl border border-dashed border-primary/60 text-primary text-xs sm:text-sm font-medium hover:bg-primary/5 transition-colors inline-flex items-center justify-center gap-1.5"
                        >
                          <Plus size={15} /> Add Another Custom Size
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Desktop & Tablet Action Buttons */}
                <div className="hidden md:flex flex-wrap gap-3 mb-6">
                  <button
                    type="button"
                    disabled={allStandardOutOfStock || totalActionCount === 0}
                    onClick={() => handleAddSelectedToCart(false)}
                    className="flex-1 inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3.5 rounded-xl font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    <ShoppingCart size={18} />
                    {allStandardOutOfStock
                      ? "Out of Stock"
                      : totalActionCount > 1
                      ? `Add ${totalActionCount} Sizes to Cart`
                      : "Add to Cart"}
                  </button>
                  <button
                    type="button"
                    disabled={allStandardOutOfStock || totalActionCount === 0}
                    onClick={() => handleAddSelectedToCart(true)}
                    className="flex-1 inline-flex items-center justify-center gap-2 border-2 border-primary text-primary px-6 py-3.5 rounded-xl font-medium hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50"
                  >
                    <Zap size={18} />
                    {totalActionCount > 1 ? `Order ${totalActionCount} Sizes` : "Order Now"}
                  </button>
                </div>

                {/* Direct WhatsApp Inquiry */}
                <a
                  href={`https://wa.me/919514971234?text=${whatsappText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#25D366]/10 text-[#15803d] border border-[#25D366]/30 px-4 py-3 rounded-xl text-sm font-medium hover:bg-[#25D366]/20 transition-colors mb-6"
                >
                  <MessageCircle size={18} />
                  Need Help or Bulk Quote? Ask on WhatsApp
                </a>

                {/* Full Description & Specifications */}
                {product.description && product.short_description && (
                  <div className="border-t border-border pt-5 mb-4">
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      Product Description
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                      {product.description}
                    </p>
                  </div>
                )}

                {product.specifications && (
                  <div className="border-t border-border pt-5">
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      Specifications
                    </h3>
                    <div className="bg-secondary/40 rounded-xl p-4 text-sm text-foreground/85 whitespace-pre-line space-y-1">
                      {product.specifications.split("\n").map((line, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <CheckCircle2 size={15} className="text-primary shrink-0 mt-0.5" />
                          <span>{line}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </AnimatedSection>
        </div>

        {/* Sticky Mobile Action Bar */}
        {primaryBasePrice && (
          <div className="md:hidden fixed bottom-16 left-0 right-0 z-30 bg-background/95 backdrop-blur-md border-t border-border px-4 py-3 shadow-lg">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                {isMultiSelection ? (
                  <>
                    <div className="text-xs text-muted-foreground truncate">
                      {[
                        ...selectedSizes.map((s) => s.size_label),
                        ...customEntries.map((e) =>
                          e.sizeText.trim() ? `Custom: ${e.sizeText.trim()}` : "Custom"
                        ),
                      ].join(", ")}
                    </div>
                    <div className="text-sm font-bold text-primary">
                      {totalActionCount} sizes selected
                    </div>
                  </>
                ) : isSingleCustomOnly ? (
                  <>
                    <div className="text-xs text-muted-foreground truncate">
                      Custom{customEntries[0].sizeText.trim() ? `: ${customEntries[0].sizeText.trim()}` : ""} •{" "}
                      {customEntries[0].quantity} {customEntries[0].orderUnit}
                    </div>
                    <div className="text-sm font-bold text-primary">
                      {formatPriceWithGst(customPerKgPrice)} / {primaryBasePrice.unit_name}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-xs text-muted-foreground truncate">
                      {primarySize?.size_label} •{" "}
                      {sizeSelections[primarySize?.id || 0]?.quantity ?? 1}{" "}
                      {primaryOrderUnit}
                    </div>
                    <div className="text-sm font-bold text-primary">
                      {formatPriceWithGst(primaryBasePrice.price)} / {primaryBasePrice.unit_name}
                    </div>
                  </>
                )}
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  disabled={allStandardOutOfStock || totalActionCount === 0}
                  onClick={() => handleAddSelectedToCart(false)}
                  className="bg-primary text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <ShoppingCart size={16} />
                  {totalActionCount > 1 ? `Add (${totalActionCount})` : "Add"}
                </button>
                <button
                  type="button"
                  disabled={allStandardOutOfStock || totalActionCount === 0}
                  onClick={() => handleAddSelectedToCart(true)}
                  className="border border-primary text-primary px-3.5 py-2.5 rounded-xl text-sm font-medium disabled:opacity-50"
                >
                  Order
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {relatedProducts.length > 0 && (
        <section className="py-12 sm:py-16 bg-secondary">
          <div className="container mx-auto px-4 lg:px-8">
            <AnimatedSection>
              <h2 className="text-2xl md:text-3xl font-greyhound text-foreground mb-6 sm:mb-8">
                Related <span className="text-primary">Products</span>
              </h2>
            </AnimatedSection>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-6">
              {relatedProducts.map((p) => (
                <Link
                  key={p.id}
                  to={`/products/${p.slug || p.id}`}
                  className="block group"
                >
                  <div className="bg-card rounded-xl overflow-hidden border border-border hover:shadow-lg hover:border-primary/30 transition-all duration-300">
                    <div className="aspect-square bg-muted overflow-hidden">
                      <img
                        src={p.image_url || "/placeholder.svg"}
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-3 sm:p-4">
                      <h3 className="text-sm sm:text-base font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                        {p.name}
                      </h3>
                      {p.min_price !== null && (
                        <p className="text-xs sm:text-sm font-bold text-primary mt-1">
                          From {formatPriceWithGst(p.min_price)}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </Layout>
  );
};

export default ProductDetail;
