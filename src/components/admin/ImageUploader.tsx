import { useState } from "react";
import { Upload, Loader2, X, Image as ImageIcon } from "lucide-react";
import { uploadAdminImage, apiFetch } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface ImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  folder: "products" | "gallery" | "general";
  label?: string;
}

const ImageUploader = ({
  value,
  onChange,
  folder,
  label = "Image",
}: ImageUploaderProps) => {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Image must be under 5 MB.",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      const res = await uploadAdminImage(file, folder);
      onChange(res.url);
      toast({
        title: "Image Uploaded",
        description: "Saved to ztoitech.com/svsvr/ storage.",
      });
    } catch (err) {
      toast({
        title: "Upload Failed",
        description: err instanceof Error ? err.message : "Could not upload image.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleClear = async () => {
    const oldUrl = value;
    onChange("");
    if (oldUrl && oldUrl.includes("/uploads/")) {
      await apiFetch("/api/admin/upload/delete", {
        method: "POST",
        body: JSON.stringify({ url: oldUrl }),
      }).catch(() => {});
    }
  };

  return (
    <div className="space-y-2.5">
      <label className="text-sm font-medium text-foreground block">{label}</label>

      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="w-24 h-24 rounded-xl border border-border bg-muted flex items-center justify-center overflow-hidden relative shrink-0">
          {value ? (
            <>
              <img src={value} alt="Preview" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={handleClear}
                aria-label="Remove image"
                className="absolute top-1 right-1 bg-black/70 text-white p-1 rounded-full hover:bg-destructive transition-colors"
              >
                <X size={12} />
              </button>
            </>
          ) : (
            <ImageIcon size={28} className="text-muted-foreground/50" />
          )}
        </div>

        <div className="flex-1 w-full space-y-2">
          <label className="inline-flex items-center justify-center gap-2 bg-secondary hover:bg-primary/10 text-foreground border border-border px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-colors w-full sm:w-auto">
            {uploading ? (
              <>
                <Loader2 size={16} className="animate-spin text-primary" />
                Uploading to PHP Storage...
              </>
            ) : (
              <>
                <Upload size={16} className="text-primary" />
                Upload Image (Max 5MB)
              </>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={uploading}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Or paste image URL (https://...)"
            className="w-full border border-border rounded-xl px-3.5 py-2 text-xs bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
      </div>
    </div>
  );
};

export default ImageUploader;
