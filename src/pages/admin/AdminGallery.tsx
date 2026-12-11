import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Images, Loader2 } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import ImageUploader from "@/components/admin/ImageUploader";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import type { GalleryItem } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const emptyForm = {
  title: "",
  caption: "",
  category: "Factory",
  image_url: "",
  sort_order: 0,
  is_active: true,
};

const AdminGallery = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ["admin-gallery"],
    queryFn: () => apiFetch<{ items: GalleryItem[] }>("/api/admin/gallery"),
  });

  const items = data?.items ?? [];
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (item: GalleryItem) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      caption: item.caption || "",
      category: item.category || "Factory",
      image_url: item.image_url,
      sort_order: Number(item.sort_order) || 0,
      is_active: Boolean(item.is_active),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.image_url.trim()) {
      toast({
        title: "Image Required",
        description: "Please upload an image or enter a valid URL.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        caption: form.caption.trim() || null,
        category: form.category.trim() || null,
      };
      if (editingId) {
        await apiFetch(`/api/admin/gallery/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        toast({ title: "Updated", description: "Gallery photo updated." });
      } else {
        await apiFetch("/api/admin/gallery", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast({ title: "Added", description: "Photo added to gallery." });
      }
      setModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["admin-gallery"] });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to save gallery item.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: GalleryItem) => {
    if (!window.confirm(`Delete "${item.title}" from gallery?`)) return;
    try {
      await apiFetch(`/api/admin/gallery/${item.id}`, { method: "DELETE" });
      toast({ title: "Deleted", description: "Gallery photo removed." });
      await queryClient.invalidateQueries({ queryKey: ["admin-gallery"] });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to delete photo.",
        variant: "destructive",
      });
    }
  };

  return (
    <AdminLayout title="Gallery Management">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <p className="text-sm text-muted-foreground">
          Upload factory, stock, and product photos stored on ztoitech.com/svsvr/.
        </p>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-medium hover:opacity-90"
        >
          <Plus size={18} /> Upload Photo
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="aspect-square bg-card border border-border rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-10 text-center">
          <Images size={44} className="mx-auto text-primary/70 mb-3" />
          <h2 className="text-lg font-semibold mb-1">Gallery is Empty</h2>
          <p className="text-sm text-muted-foreground mb-5">
            Upload photos of your manufacturing facility and stirrup stock.
          </p>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-medium"
          >
            <Plus size={16} /> Upload First Photo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-card border border-border rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-square bg-muted relative overflow-hidden">
                <img
                  src={item.image_url}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />
                <span
                  className={`absolute top-2 right-2 text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                    item.is_active
                      ? "bg-green-600 text-white"
                      : "bg-black/70 text-white"
                  }`}
                >
                  {item.is_active ? "Visible" : "Hidden"}
                </span>
              </div>
              <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-sm text-foreground line-clamp-1">
                    {item.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                    {item.category || "General"} {item.caption ? `• ${item.caption}` : ""}
                  </p>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-border/60">
                  <button
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-xs hover:bg-secondary"
                  >
                    <Pencil size={12} /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-destructive/30 text-destructive text-xs hover:bg-destructive/10"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Gallery Photo" : "Add Gallery Photo"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 mt-2">
            <ImageUploader
              label="Gallery Image *"
              folder="gallery"
              value={form.image_url}
              onChange={(url) => setForm({ ...form, image_url: url })}
            />

            <div>
              <label className="text-sm font-medium block mb-1">
                Title <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. CNC Stirrup Bending Unit"
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-background"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium block mb-1">Category Tag</label>
                <input
                  type="text"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="Factory / Stock / Products"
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
            </div>

            <div>
              <label className="text-sm font-medium block mb-1">Caption</label>
              <textarea
                rows={2}
                value={form.caption}
                onChange={(e) => setForm({ ...form, caption: e.target.value })}
                placeholder="Optional photo description..."
                className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-background resize-none"
              />
            </div>

            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="w-4 h-4 accent-primary"
              />
              Visible in Gallery
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-border text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                {editingId ? "Update Photo" : "Save Photo"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminGallery;
