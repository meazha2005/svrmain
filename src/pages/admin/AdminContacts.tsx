import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MessageSquare,
  Search,
  Phone,
  Mail,
  Trash2,
  MessageCircle,
  Loader2,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import type { ContactInquiry } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const CONTACT_STATUSES = ["new", "read", "replied", "archived"] as const;

const AdminContacts = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<ContactInquiry | null>(null);
  const [editStatus, setEditStatus] = useState<string>("read");
  const [editNotes, setEditNotes] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-contacts", search, statusFilter],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter !== "all") qs.set("status", statusFilter);
      return apiFetch<{ contacts: ContactInquiry[] }>(
        `/api/admin/contacts?${qs.toString()}`
      );
    },
  });

  const contacts = data?.contacts ?? [];

  const openContact = async (c: ContactInquiry) => {
    setSelected(c);
    setEditStatus(c.status === "new" ? "read" : c.status);
    setEditNotes(c.admin_notes || "");

    if (c.status === "new") {
      await apiFetch(`/api/admin/contacts/${c.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "read" }),
      }).catch(() => {});
      void queryClient.invalidateQueries({ queryKey: ["admin-contacts"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    }
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await apiFetch(`/api/admin/contacts/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: editStatus,
          admin_notes: editNotes.trim() || null,
        }),
      });
      toast({ title: "Updated", description: "Contact status saved." });
      setSelected(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-contacts"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] }),
      ]);
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to update contact.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: ContactInquiry) => {
    if (!window.confirm(`Delete inquiry from "${c.name}"?`)) return;
    try {
      await apiFetch(`/api/admin/contacts/${c.id}`, { method: "DELETE" });
      toast({ title: "Deleted", description: "Inquiry removed." });
      setSelected(null);
      await queryClient.invalidateQueries({ queryKey: ["admin-contacts"] });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Delete failed.",
        variant: "destructive",
      });
    }
  };

  return (
    <AdminLayout title="Contact Inquiries">
      <div className="bg-card border border-border rounded-2xl p-4 mb-5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, email, message..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-background text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-border bg-background text-sm"
        >
          <option value="all">All Statuses</option>
          {CONTACT_STATUSES.map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 bg-card border border-border rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : contacts.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-10 text-center">
          <MessageSquare size={42} className="mx-auto text-primary/70 mb-3" />
          <h2 className="text-lg font-semibold mb-1">No Inquiries Yet</h2>
          <p className="text-sm text-muted-foreground">
            Customer inquiries from the Contact Us page will show here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {contacts.map((c) => (
            <div
              key={c.id}
              onClick={() => openContact(c)}
              className="bg-card border border-border rounded-2xl p-4 hover:border-primary/40 cursor-pointer transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">{c.name}</span>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                        c.status === "new"
                          ? "bg-amber-100 text-amber-800"
                          : c.status === "replied"
                          ? "bg-green-100 text-green-700"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {c.phone} {c.email ? `• ${c.email}` : ""}{" "}
                    {c.subject ? `• ${c.subject}` : ""}
                  </div>
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(c.created_at).toLocaleString("en-IN")}
                </span>
              </div>
              <p className="text-sm text-foreground/80 mt-2 line-clamp-2">{c.message}</p>
            </div>
          ))}
        </div>
      )}

      <Dialog open={selected !== null} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Inquiry from {selected?.name}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 mt-2">
              <div className="bg-secondary/50 rounded-xl p-4 text-sm space-y-2">
                <div className="flex flex-wrap gap-3">
                  <a
                    href={`tel:${selected.phone.replace(/\s+/g, "")}`}
                    className="inline-flex items-center gap-1.5 text-primary font-medium hover:underline"
                  >
                    <Phone size={14} /> {selected.phone}
                  </a>
                  {selected.email && (
                    <a
                      href={`mailto:${selected.email}`}
                      className="inline-flex items-center gap-1.5 text-primary font-medium hover:underline"
                    >
                      <Mail size={14} /> {selected.email}
                    </a>
                  )}
                </div>
                {selected.subject && (
                  <div className="text-xs text-muted-foreground">
                    <strong>Subject:</strong> {selected.subject}
                  </div>
                )}
                <div className="bg-background border border-border rounded-lg p-3 whitespace-pre-wrap text-foreground">
                  {selected.message}
                </div>
              </div>

              <a
                href={`https://wa.me/${selected.phone.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] text-white py-2.5 rounded-xl text-sm font-medium"
              >
                <MessageCircle size={16} /> Reply via WhatsApp
              </a>

              <div className="grid grid-cols-1 gap-3 border-t border-border pt-3">
                <div>
                  <label className="text-xs font-medium block mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full border border-border rounded-xl px-3 py-2 text-sm bg-background"
                  >
                    {CONTACT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium block mb-1">Internal Notes</label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Quote given, follow-up date..."
                    className="w-full border border-border rounded-xl px-3 py-2 text-sm bg-background resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => handleDelete(selected)}
                  className="inline-flex items-center gap-1.5 text-xs text-destructive hover:underline"
                >
                  <Trash2 size={14} /> Delete Inquiry
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="px-4 py-2 rounded-xl border border-border text-sm"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60"
                  >
                    {saving && <Loader2 size={14} className="animate-spin" />}
                    Save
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

export default AdminContacts;
