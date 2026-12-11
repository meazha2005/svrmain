import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { X, ChevronLeft, ChevronRight, Images } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Layout from "@/components/Layout";
import AnimatedSection from "@/components/AnimatedSection";
import { apiFetch } from "@/lib/api";
import type { GalleryItem } from "@/types";

const Gallery = () => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const { data, isLoading } = useQuery({
    queryKey: ["public-gallery"],
    queryFn: () => apiFetch<{ items: GalleryItem[] }>("/api/gallery"),
  });

  const items = data?.items ?? [];

  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === "all") return items;
    return items.filter((item) => item.category === selectedCategory);
  }, [items, selectedCategory]);

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedIndex === null) return;
    setSelectedIndex((selectedIndex - 1 + filteredItems.length) % filteredItems.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedIndex === null) return;
    setSelectedIndex((selectedIndex + 1) % filteredItems.length);
  };

  return (
    <Layout>
      <section className="py-12 sm:py-16 bg-gradient-to-r from-primary/5 to-secondary">
        <div className="container mx-auto px-4 lg:px-8">
          <AnimatedSection>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-greyhound text-foreground mb-3">
              Our <span className="text-primary">Gallery</span>
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl">
              A glimpse into our CNC manufacturing facility, stirrup stock, and dispatch operations.
            </p>
          </AnimatedSection>
        </div>
      </section>

      <section className="py-8 sm:py-12 bg-background">
        <div className="container mx-auto px-4 lg:px-8">
          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-4">
              <button
                onClick={() => setSelectedCategory("all")}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium shrink-0 transition-colors ${
                  selectedCategory === "all"
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-foreground/80 hover:bg-primary/10"
                }`}
              >
                All Photos
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium shrink-0 transition-colors ${
                    selectedCategory === cat
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-foreground/80 hover:bg-primary/10"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="aspect-square rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-secondary/40 border border-border rounded-2xl p-10 text-center">
              <Images size={44} className="mx-auto text-primary/70 mb-3" />
              <h2 className="text-xl font-greyhound text-foreground mb-2">
                Gallery Updating Soon
              </h2>
              <p className="text-sm text-muted-foreground">
                Factory and product photos uploaded via our Admin Gallery Manager will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-5">
              {filteredItems.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedIndex(i)}
                  className="w-full group rounded-xl overflow-hidden border border-border hover:shadow-lg transition-all duration-300 text-left"
                >
                  <div className="aspect-square bg-muted relative overflow-hidden">
                    <img
                      src={img.image_url}
                      alt={img.title || img.caption || "Sri Vinayaga Rings"}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-3">
                      <span className="text-white text-xs sm:text-sm font-medium line-clamp-1 block">
                        {img.title}
                      </span>
                      {img.caption && (
                        <span className="text-white/80 text-[11px] line-clamp-1 block">
                          {img.caption}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox */}
      <AnimatePresence>
        {selectedIndex !== null && filteredItems[selectedIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
            onClick={() => setSelectedIndex(null)}
          >
            <button
              aria-label="Close lightbox"
              onClick={() => setSelectedIndex(null)}
              className="absolute top-4 right-4 text-white/80 hover:text-primary p-2"
            >
              <X size={30} />
            </button>

            {filteredItems.length > 1 && (
              <>
                <button
                  aria-label="Previous image"
                  onClick={handlePrev}
                  className="absolute left-2 sm:left-6 text-white/80 hover:text-primary p-2 rounded-full bg-black/40"
                >
                  <ChevronLeft size={28} />
                </button>
                <button
                  aria-label="Next image"
                  onClick={handleNext}
                  className="absolute right-2 sm:right-6 text-white/80 hover:text-primary p-2 rounded-full bg-black/40"
                >
                  <ChevronRight size={28} />
                </button>
              </>
            )}

            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="max-w-3xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={filteredItems[selectedIndex].image_url}
                alt={filteredItems[selectedIndex].title}
                className="w-full max-h-[75vh] object-contain rounded-xl mx-auto"
              />
              <div className="text-center mt-4 px-4">
                <p className="text-white font-semibold text-base sm:text-lg">
                  {filteredItems[selectedIndex].title}
                </p>
                {filteredItems[selectedIndex].caption && (
                  <p className="text-white/75 text-sm mt-1">
                    {filteredItems[selectedIndex].caption}
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default Gallery;
