import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingBag, Loader2, Send } from "lucide-react";
import Layout from "@/components/Layout";
import AnimatedSection from "@/components/AnimatedSection";
import { getCartItemKey, useCart } from "@/context/CartContext";
import { useToast } from "@/hooks/use-toast";
import { apiFetch, formatPriceWithGst } from "@/lib/api";
import type { OrderItemRecord, OrderRecord } from "@/types";

interface CreateOrderResponse {
  order: OrderRecord;
  items: OrderItemRecord[];
}

const Checkout = () => {
  const { items, clearCart } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    city: "",
  });

  if (items.length === 0) {
    return (
      <Layout>
        <section className="py-24 sm:py-32 bg-background">
          <div className="container mx-auto px-4 text-center">
            <ShoppingBag size={64} className="mx-auto text-muted-foreground/60 mb-5" />
            <h1 className="text-2xl sm:text-3xl font-greyhound text-foreground mb-3">
              No Items to Checkout
            </h1>
            <p className="text-muted-foreground mb-7">Add products to your cart first.</p>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-xl font-medium hover:opacity-90"
            >
              Browse Products
            </Link>
          </div>
        </section>
      </Layout>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!form.customer_name.trim() || !form.customer_phone.trim() || !form.city.trim()) {
      toast({
        title: "Missing Details",
        description: "Name, Phone, and Area / City are required.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customer_name: form.customer_name.trim(),
        customer_phone: form.customer_phone.trim(),
        customer_email: form.customer_email.trim() || null,
        city: form.city.trim(),
        items: items.map((i) => ({
          product_id: i.productId,
          size_id: i.sizeId,
          price_id: i.priceId,
          order_unit: i.unitName,
          custom_size: i.customSize || null,
          quantity: i.quantity,
        })),
      };

      const created = await apiFetch<CreateOrderResponse>("/api/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      clearCart();
      toast({
        title: "Order Placed!",
        description: `Order #${created.order.order_number} submitted successfully.`,
      });
      navigate(`/order-success/${created.order.order_number}`, {
        state: { order: created.order, items: created.items },
      });
    } catch (err) {
      toast({
        title: "Order Error",
        description: err instanceof Error ? err.message : "Failed to submit order.",
        variant: "destructive",
      });
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <section className="py-10 sm:py-14 bg-gradient-to-r from-primary/5 to-secondary">
        <div className="container mx-auto px-4 lg:px-8">
          <AnimatedSection>
            <h1 className="text-3xl sm:text-4xl font-greyhound text-foreground">
              Place Your <span className="text-primary">Order</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Enter your details to place your order. No online payment needed.
            </p>
          </AnimatedSection>
        </div>
      </section>

      <section className="py-8 sm:py-12 bg-background">
        <div className="container mx-auto px-4 lg:px-8">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Left: Simple Contact & Area/City Form */}
            <div className="lg:col-span-2">
              <div className="bg-card border border-border rounded-2xl p-5 sm:p-7">
                <h2 className="text-xl font-greyhound text-foreground mb-5">
                  Customer Details
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">
                      Name <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={form.customer_name}
                      onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                      className="w-full border border-border rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">
                      Phone <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={20}
                      value={form.customer_phone}
                      onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                      className="w-full border border-border rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      maxLength={191}
                      value={form.customer_email}
                      onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                      className="w-full border border-border rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
                      placeholder="you@example.com"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">
                      Area / City <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={200}
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full border border-border rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
                      placeholder="e.g. Arasoor, Tisayanvilai / Chennai"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Order Items Summary */}
            <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 lg:sticky lg:top-24">
              <h2 className="text-xl font-greyhound text-foreground mb-4">Order Items</h2>
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1 border-b border-border pb-4 mb-5">
                {items.map((item) => (
                  <div key={getCartItemKey(item)} className="flex justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">
                        {item.productName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {item.sizeLabel} • {item.quantity} × {item.unitName}
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-primary shrink-0 text-right">
                      {formatPriceWithGst(item.unitPrice)} / {item.priceUnit || "Kg"}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-primary text-primary-foreground py-3.5 rounded-xl font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Submitting Order...
                  </>
                ) : (
                  <>
                    <Send size={18} /> Place Order
                  </>
                )}
              </button>

              <p className="text-[11px] text-muted-foreground text-center mt-3">
                No payment is collected online. Our shop team will confirm your order and dispatch details.
              </p>
            </div>
          </form>
        </div>
      </section>
    </Layout>
  );
};

export default Checkout;
