import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Eye, Loader2, Printer, ShoppingCart, Phone, MessageCircle } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { apiFetch, formatPriceWithGst } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import type { OrderItemRecord, OrderRecord } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const AdminOrders = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [editOrderStatus, setEditOrderStatus] = useState<string>("pending");
  const [editAdminNotes, setEditAdminNotes] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-orders", search, orderStatusFilter],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (orderStatusFilter !== "all") qs.set("order_status", orderStatusFilter);
      return apiFetch<{ orders: OrderRecord[] }>(`/api/admin/orders?${qs.toString()}`);
    },
  });

  const { data: detailData, isLoading: loadingDetail } = useQuery({
    queryKey: ["admin-order-detail", selectedOrderId],
    queryFn: () =>
      apiFetch<{
        order: OrderRecord;
        items: OrderItemRecord[];
      }>(`/api/admin/orders/${selectedOrderId}`),
    enabled: selectedOrderId !== null,
  });

  const openOrderModal = (order: OrderRecord) => {
    setSelectedOrderId(order.id ?? null);
    setEditOrderStatus(order.order_status);
    setEditAdminNotes(order.admin_notes || "");
  };

  const handleSaveOrder = async () => {
    if (!selectedOrderId) return;
    setSaving(true);
    try {
      await apiFetch(`/api/admin/orders/${selectedOrderId}`, {
        method: "PATCH",
        body: JSON.stringify({
          order_status: editOrderStatus,
          admin_notes: editAdminNotes.trim() || null,
        }),
      });
      toast({ title: "Order Updated", description: "Order status and notes saved." });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-orders"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-order-detail", selectedOrderId] }),
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] }),
      ]);
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to update order.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const orders = data?.orders ?? [];

  return (
    <AdminLayout title="Orders Management">
      {/* Filters */}
      <div className="bg-card border border-border rounded-2xl p-4 mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order #, Name, Phone, City..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-background text-sm"
          />
        </div>
        <select
          value={orderStatusFilter}
          onChange={(e) => setOrderStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-border bg-background text-sm"
        >
          <option value="all">All Order Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 bg-card border border-border rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-10 text-center">
          <ShoppingCart size={42} className="mx-auto text-primary/70 mb-3" />
          <h2 className="text-lg font-semibold mb-1">No Orders Found</h2>
          <p className="text-sm text-muted-foreground">
            Orders placed by customers will appear here for management.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="md:hidden space-y-3">
            {orders.map((o) => (
              <div
                key={o.id}
                onClick={() => openOrderModal(o)}
                className="bg-card border border-border rounded-2xl p-4 space-y-2.5 cursor-pointer hover:border-primary/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-foreground">{o.order_number}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-primary/10 text-primary">
                    {o.order_status}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {o.customer_name} • {o.customer_phone} • {o.city}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-muted-foreground">
                    {o.items_count ?? 0} {Number(o.items_count) === 1 ? "item" : "items"} •{" "}
                    {new Date(o.created_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                  <span className="text-xs text-primary font-medium inline-flex items-center gap-1">
                    <Eye size={13} /> Manage
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block bg-card border border-border rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-secondary/60 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Order #</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">City / Pincode</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-secondary/20">
                      <td className="px-4 py-3 font-semibold">
                        <div>{o.order_number}</div>
                        <div className="text-[11px] text-muted-foreground font-normal">
                          {new Date(o.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{o.customer_name}</div>
                        <div className="text-xs text-muted-foreground">{o.customer_phone}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {o.city}
                        {o.pincode ? ` - ${o.pincode}` : ""}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium">
                        {o.items_count ?? 0} {Number(o.items_count) === 1 ? "item" : "items"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-primary/10 text-primary">
                          {o.order_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => openOrderModal(o)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-secondary"
                        >
                          <Eye size={13} /> Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Order Detail Modal */}
      <Dialog
        open={selectedOrderId !== null}
        onOpenChange={(open) => !open && setSelectedOrderId(null)}
      >
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-2">
              <span>Order {detailData?.order.order_number || ""}</span>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 text-xs font-normal border border-border px-2.5 py-1.5 rounded-lg print:hidden"
              >
                <Printer size={13} /> Print
              </button>
            </DialogTitle>
          </DialogHeader>

          {loadingDetail || !detailData ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-5 mt-2">
              {/* Customer & Address */}
              <div className="bg-secondary/40 rounded-xl p-4 text-sm space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-foreground">
                    {detailData.order.customer_name} • {detailData.order.customer_phone}
                  </div>
                  <div className="flex gap-2 print:hidden">
                    <a
                      href={`tel:${detailData.order.customer_phone.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-1 text-xs bg-[#0088cc] text-white px-2.5 py-1 rounded-lg"
                    >
                      <Phone size={12} /> Call
                    </a>
                    <a
                      href={`https://wa.me/${detailData.order.customer_phone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs bg-[#25D366] text-white px-2.5 py-1 rounded-lg"
                    >
                      <MessageCircle size={12} /> WhatsApp
                    </a>
                  </div>
                </div>
                {detailData.order.customer_email && (
                  <div className="text-muted-foreground">{detailData.order.customer_email}</div>
                )}
                <div className="text-muted-foreground">
                  {[
                    detailData.order.address_line1,
                    detailData.order.address_line2,
                    detailData.order.city,
                    detailData.order.state,
                    detailData.order.pincode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </div>
                {detailData.order.notes && (
                  <div className="text-xs bg-background p-2 rounded-lg border border-border mt-2">
                    <strong>Customer Note:</strong> {detailData.order.notes}
                  </div>
                )}
              </div>

              {/* Line Items */}
              <div className="border border-border rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-secondary/50 text-xs text-muted-foreground text-left">
                    <tr>
                      <th className="p-3">Item</th>
                      <th className="p-3">Qty / Unit</th>
                      <th className="p-3 text-right">Listed Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {detailData.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="p-3">
                          <div className="font-medium">{item.product_name}</div>
                          <div className="text-xs text-muted-foreground">
                            Size: {item.size_label}
                          </div>
                        </td>
                        <td className="p-3">
                          {item.quantity} × {item.unit_name}
                        </td>
                        <td className="p-3 text-right font-semibold text-primary">
                          {formatPriceWithGst(item.unit_price)} / {item.price_unit || "Kg"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Admin Controls */}
              <div className="border-t border-border pt-4 space-y-3 print:hidden">
                <div>
                  <label className="text-xs font-medium block mb-1">Order Status</label>
                  <select
                    value={editOrderStatus}
                    onChange={(e) => setEditOrderStatus(e.target.value)}
                    className="w-full border border-border rounded-xl px-3 py-2 text-sm bg-background"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium block mb-1">Admin Notes</label>
                  <textarea
                    rows={2}
                    value={editAdminNotes}
                    onChange={(e) => setEditAdminNotes(e.target.value)}
                    placeholder="Dispatch vehicle no, shop confirmation note, delivery schedule..."
                    className="w-full border border-border rounded-xl px-3 py-2 text-sm bg-background resize-none"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedOrderId(null)}
                    className="px-4 py-2 rounded-xl border border-border text-sm"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveOrder}
                    className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60"
                  >
                    {saving && <Loader2 size={14} className="animate-spin" />}
                    Update Order
                  </button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminOrders;
