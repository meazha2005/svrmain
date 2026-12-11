import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, PackageSearch, Loader2 } from "lucide-react";
import Layout from "@/components/Layout";
import AnimatedSection from "@/components/AnimatedSection";
import { apiFetch, formatPriceWithGst } from "@/lib/api";
import type { OrderItemRecord, OrderRecord } from "@/types";

const TrackOrder = () => {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get("order") || "");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    order: OrderRecord;
    items: OrderItemRecord[];
  } | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const data = await apiFetch<{
        order: OrderRecord;
        items: OrderItemRecord[];
      }>(
        `/api/orders/track/${encodeURIComponent(orderNumber.trim())}?phone=${encodeURIComponent(
          phone.trim()
        )}`
      );
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order not found");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <section className="py-12 sm:py-16 bg-gradient-to-r from-primary/5 to-secondary">
        <div className="container mx-auto px-4 lg:px-8">
          <AnimatedSection>
            <h1 className="text-3xl sm:text-4xl font-greyhound text-foreground mb-2">
              Track Your <span className="text-primary">Order</span>
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Enter your order number and mobile number to check live order status.
            </p>
          </AnimatedSection>
        </div>
      </section>

      <section className="py-10 sm:py-14 bg-background">
        <div className="container mx-auto px-4 max-w-xl">
          <form
            onSubmit={handleTrack}
            className="bg-card border border-border rounded-2xl p-5 sm:p-7 space-y-4 mb-8"
          >
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">
                Order Number <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="e.g. SVR-20261211-A1B2C3"
                className="w-full border border-border rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">
                Registered Mobile Number <span className="text-destructive">*</span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full border border-border rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            {error && (
              <div className="bg-destructive/10 text-destructive text-sm px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-primary-foreground py-3 rounded-xl font-medium hover:opacity-90 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
              Check Order Status
            </button>
          </form>

          {result ? (
            <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                <div>
                  <div className="text-xs text-muted-foreground">Order Number</div>
                  <div className="font-bold text-lg text-foreground">
                    {result.order.order_number}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase bg-primary/10 text-primary">
                  {result.order.order_status}
                </span>
              </div>

              <div className="text-sm space-y-1 text-muted-foreground">
                <div>
                  <strong className="text-foreground">Customer:</strong>{" "}
                  {result.order.customer_name}
                </div>
                <div>
                  <strong className="text-foreground">Area / City:</strong>{" "}
                  {[
                    result.order.address_line1,
                    result.order.address_line2,
                    result.order.city,
                    result.order.state,
                    result.order.pincode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </div>
              </div>

              <div className="space-y-2 border-t border-border pt-4">
                {result.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between text-sm gap-2">
                    <span>
                      {it.product_name} ({it.size_label}) × {it.quantity} {it.unit_name}
                    </span>
                    <span className="font-semibold text-primary shrink-0">
                      {formatPriceWithGst(it.unit_price)} / {it.price_unit || "Kg"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-6 text-sm flex flex-col items-center gap-2">
              <PackageSearch size={32} className="text-muted-foreground/50" />
              <span>Your order details and live status will appear here.</span>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default TrackOrder;
