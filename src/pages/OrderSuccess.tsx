import { useEffect, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  MessageCircle,
  Phone,
  Printer,
  ArrowRight,
  Package,
} from "lucide-react";
import Layout from "@/components/Layout";
import { apiFetch, formatPriceWithGst } from "@/lib/api";
import type { OrderItemRecord, OrderRecord } from "@/types";

interface OrderState {
  order?: OrderRecord;
  items?: OrderItemRecord[];
}

const OrderSuccess = () => {
  const { orderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const state = (location.state as OrderState) || {};

  const [order, setOrder] = useState<OrderRecord | null>(state.order || null);
  const [items, setItems] = useState<OrderItemRecord[]>(state.items || []);
  const [loading, setLoading] = useState(!state.order);

  const phoneQuery = searchParams.get("phone") || "";

  useEffect(() => {
    if (!state.order && orderNumber && phoneQuery) {
      setLoading(true);
      apiFetch<{ order: OrderRecord; items: OrderItemRecord[] }>(
        `/api/orders/track/${encodeURIComponent(orderNumber)}?phone=${encodeURIComponent(phoneQuery)}`
      )
        .then((res) => {
          setOrder(res.order);
          setItems(res.items);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [orderNumber, phoneQuery, state.order]);

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center">
          <p className="text-muted-foreground">Loading order slip...</p>
        </div>
      </Layout>
    );
  }

  if (!order) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center max-w-md">
          <Package size={56} className="mx-auto text-primary mb-4" />
          <h1 className="text-2xl sm:text-3xl font-greyhound text-foreground mb-2">
            Order #{orderNumber}
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            Enter your phone number on our Order Tracker page to view full order details.
          </p>
          <Link
            to={`/track-order?order=${encodeURIComponent(orderNumber || "")}`}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-xl font-medium"
          >
            Track This Order <ArrowRight size={16} />
          </Link>
        </div>
      </Layout>
    );
  }

  const formattedLocation = [
    order.address_line1,
    order.address_line2,
    order.city,
    order.state,
    order.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const whatsappSummary = encodeURIComponent(
    `Hello Sri Vinayaga Rings,\nOrder Number: ${order.order_number}\nName: ${
      order.customer_name
    }\nPhone: ${order.customer_phone}\nItems:\n${items
      .map(
        (i) =>
          `• ${i.product_name} (${i.size_label}) - ${i.quantity} × ${i.unit_name} (${formatPriceWithGst(
            i.unit_price
          )}/${i.price_unit || "Kg"})`
      )
      .join("\n")}\nArea / City: ${formattedLocation}`
  );

  return (
    <Layout>
      <section className="py-10 sm:py-14 bg-background">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="text-center border-b border-border pb-6 mb-6">
              <div className="w-16 h-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={36} />
              </div>
              <h1 className="text-2xl sm:text-3xl font-greyhound text-foreground mb-2">
                Order Received!
              </h1>
              <p className="text-sm text-muted-foreground">
                Order Number:{" "}
                <span className="font-bold text-foreground select-all">
                  {order.order_number}
                </span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Our team will review your order and contact you shortly.
              </p>
            </div>

            {/* Contact Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              <a
                href={`https://wa.me/919514971234?text=${whatsappSummary}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-[#25D366] text-white px-4 py-3 rounded-xl font-medium text-sm hover:opacity-95 transition-opacity"
              >
                <MessageCircle size={18} />
                Send Order on WhatsApp
              </a>
              <a
                href="tel:+919514971234"
                className="inline-flex items-center justify-center gap-2 bg-[#0088cc] text-white px-4 py-3 rounded-xl font-medium text-sm hover:opacity-95 transition-opacity"
              >
                <Phone size={18} />
                Call Shop (+91 9514971234)
              </a>
            </div>

            {/* Customer & Order Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-secondary/50 rounded-xl p-4 mb-6 text-sm">
              <div>
                <div className="text-xs text-muted-foreground mb-1">Customer &amp; Location</div>
                <div className="font-semibold text-foreground">{order.customer_name}</div>
                <div className="text-muted-foreground">{order.customer_phone}</div>
                {order.customer_email && (
                  <div className="text-muted-foreground">{order.customer_email}</div>
                )}
                <div className="text-muted-foreground mt-1">{formattedLocation}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Order Details</div>
                <div className="flex justify-between py-0.5">
                  <span className="text-muted-foreground">Status:</span>
                  <span className="font-semibold capitalize px-2 py-0.5 rounded-full text-xs bg-primary/10 text-primary">
                    {order.order_status}
                  </span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-muted-foreground">Items:</span>
                  <span className="font-medium text-foreground">{items.length}</span>
                </div>
              </div>
            </div>

            {/* Items Breakdown */}
            <div className="space-y-3 border-b border-border pb-4 mb-6">
              <h2 className="font-semibold text-sm text-foreground">Items Ordered</h2>
              {items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-3 text-sm">
                  <div>
                    <div className="font-medium text-foreground">{item.product_name}</div>
                    <div className="text-xs text-muted-foreground">
                      Size: {item.size_label} • {item.quantity} × {item.unit_name}
                    </div>
                  </div>
                  <div className="font-semibold text-primary shrink-0">
                    {formatPriceWithGst(item.unit_price)} / {item.price_unit || "Kg"}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground border border-border px-4 py-2.5 rounded-xl"
              >
                <Printer size={16} /> Print Order Slip
              </button>
              <Link
                to="/products"
                className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium"
              >
                Continue Shopping <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default OrderSuccess;
