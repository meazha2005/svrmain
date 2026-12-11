import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ShoppingCart,
  Package,
  MessageSquare,
  Clock,
  ArrowRight,
  Images,
  CheckCircle2,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import AdminLayout from "@/components/admin/AdminLayout";
import { apiFetch } from "@/lib/api";

interface DashboardResponse {
  stats: {
    total_orders: number;
    pending_orders: number;
    confirmed_orders: number;
    delivered_orders: number;
    total_products: number;
    active_products: number;
    total_contacts: number;
    unread_contacts: number;
    total_gallery: number;
  };
  chart: Array<{ day: string; orders: number }>;
  recentOrders: Array<{
    id: number;
    order_number: string;
    customer_name: string;
    customer_phone: string;
    city: string;
    order_status: string;
    items_count: number;
    created_at: string;
  }>;
  recentContacts: Array<{
    id: number;
    name: string;
    phone: string;
    subject: string | null;
    status: string;
    created_at: string;
  }>;
}

const AdminDashboard = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => apiFetch<DashboardResponse>("/api/admin/dashboard"),
  });

  const stats = data?.stats;
  const chartData = (data?.chart ?? []).map((row) => ({
    ...row,
    dayLabel: new Date(row.day).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    }),
  }));

  const kpis = [
    {
      label: "Total Orders",
      value: String(stats?.total_orders ?? 0),
      sub: `${stats?.confirmed_orders ?? 0} confirmed • ${stats?.delivered_orders ?? 0} delivered`,
      icon: ShoppingCart,
      color: "bg-primary/15 text-primary",
    },
    {
      label: "Pending Orders",
      value: String(stats?.pending_orders ?? 0),
      sub: "Awaiting admin confirmation",
      icon: Clock,
      color: "bg-amber-100 text-amber-700",
    },
    {
      label: "Products",
      value: `${stats?.active_products ?? 0} / ${stats?.total_products ?? 0}`,
      sub: "Active in storefront",
      icon: Package,
      color: "bg-blue-100 text-blue-700",
    },
    {
      label: "Contact Inquiries",
      value: String(stats?.total_contacts ?? 0),
      sub: `${stats?.unread_contacts ?? 0} unread messages`,
      icon: MessageSquare,
      color: "bg-green-100 text-green-700",
    },
  ];

  return (
    <AdminLayout title="Dashboard">
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-card border border-border rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="bg-card border border-border rounded-2xl p-5 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-medium text-muted-foreground">{kpi.label}</div>
                    <div className="text-2xl font-bold text-foreground mt-1">{kpi.value}</div>
                    <div className="text-xs text-muted-foreground mt-1">{kpi.sub}</div>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${kpi.color}`}>
                    <Icon size={20} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Shortcuts */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link
              to="/admin/products"
              className="bg-card border border-border hover:border-primary/40 rounded-xl p-3.5 flex items-center gap-2.5 text-sm font-medium transition-colors"
            >
              <Package size={18} className="text-primary" /> Manage Products
            </Link>
            <Link
              to="/admin/orders"
              className="bg-card border border-border hover:border-primary/40 rounded-xl p-3.5 flex items-center gap-2.5 text-sm font-medium transition-colors"
            >
              <CheckCircle2 size={18} className="text-primary" /> Orders ({stats?.pending_orders ?? 0})
            </Link>
            <Link
              to="/admin/gallery"
              className="bg-card border border-border hover:border-primary/40 rounded-xl p-3.5 flex items-center gap-2.5 text-sm font-medium transition-colors"
            >
              <Images size={18} className="text-primary" /> Gallery ({stats?.total_gallery ?? 0})
            </Link>
          </div>

          {/* 14-Day Order Volume Chart */}
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-foreground">
                14-Day Order Volume
              </h2>
            </div>
            {chartData.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-sm text-muted-foreground">
                Order trend chart will populate as customer orders arrive.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                    <XAxis dataKey="dayLabel" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="orders"
                      name="Orders"
                      stroke="#f4711f"
                      fill="#f4711f"
                      fillOpacity={0.18}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Recent Orders & Inquiries */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-foreground">Recent Orders</h2>
                <Link
                  to="/admin/orders"
                  className="text-xs text-primary font-medium inline-flex items-center gap-1 hover:underline"
                >
                  View All <ArrowRight size={14} />
                </Link>
              </div>
              {(data?.recentOrders ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">No orders yet.</p>
              ) : (
                <div className="space-y-3">
                  {data!.recentOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-secondary/40 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-foreground truncate">
                          {ord.order_number}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {ord.customer_name} • {ord.customer_phone} • {ord.city}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[11px] uppercase font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary">
                          {ord.order_status}
                        </span>
                        <div className="text-[11px] text-muted-foreground mt-1">
                          {ord.items_count} {Number(ord.items_count) === 1 ? "item" : "items"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-foreground">
                  Recent Contact Inquiries
                </h2>
                <Link
                  to="/admin/contacts"
                  className="text-xs text-primary font-medium inline-flex items-center gap-1 hover:underline"
                >
                  View All <ArrowRight size={14} />
                </Link>
              </div>
              {(data?.recentContacts ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No inquiries yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {data!.recentContacts.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-secondary/40 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-foreground truncate">{c.name}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          {c.phone} {c.subject ? `• ${c.subject}` : ""}
                        </div>
                      </div>
                      <span
                        className={`text-[11px] uppercase font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                          c.status === "new"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-secondary text-foreground/70"
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminDashboard;
