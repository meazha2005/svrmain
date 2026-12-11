import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Search, SlidersHorizontal, Package, ArrowRight } from "lucide-react";
import Layout from "@/components/Layout";
import AnimatedSection from "@/components/AnimatedSection";
import { apiFetch, formatPriceWithGst } from "@/lib/api";
import type { Product } from "@/types";

const Products = () => {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("default");

  const { data: prodData, isLoading } = useQuery({
    queryKey: ["public-products", sortBy],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (sortBy !== "default") {
        qs.set("sort", sortBy);
      }
      const queryStr = qs.toString();
      return apiFetch<{ products: Product[] }>(
        `/api/products${queryStr ? `?${queryStr}` : ""}`
      );
    },
  });

  const rawProducts = prodData?.products ?? [];

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawProducts;
    return rawProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.short_description && p.short_description.toLowerCase().includes(q)) ||
        p.sizes.some((s) => s.size_label.toLowerCase().includes(q))
    );
  }, [rawProducts, searchQuery]);

  return (
    <Layout>
      <section className="py-12 sm:py-16 bg-gradient-to-r from-primary/5 to-secondary">
        <div className="container mx-auto px-4 lg:px-8">
          <AnimatedSection>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-greyhound text-foreground mb-3">
              Our <span className="text-primary">Products</span>
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl">
              Select product size and order by Piece, Bundle, Kg, or Ton. All prices shown are exclusive of GST.
            </p>
          </AnimatedSection>
        </div>
      </section>

      <section className="py-8 sm:py-12 bg-background">
        <div className="container mx-auto px-4 lg:px-8">
          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products or sizes..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <SlidersHorizontal size={16} className="text-muted-foreground" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 w-full sm:w-auto"
              >
                <option value="default">Featured Order</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </div>
          </div>

          {/* Product Grid */}
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="bg-card border border-border rounded-xl p-3 animate-pulse">
                  <div className="aspect-square bg-muted rounded-lg mb-3" />
                  <div className="h-4 bg-muted rounded w-4/5 mb-2" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-secondary/40 border border-border rounded-2xl p-8 sm:p-14 text-center">
              <Package size={48} className="mx-auto text-primary/70 mb-3" />
              <h2 className="text-xl sm:text-2xl font-greyhound text-foreground mb-2">
                {searchQuery ? "No Matching Products Found" : "No Products Available Yet"}
              </h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
                {searchQuery
                  ? "Try clearing your search query."
                  : "Products added by the admin will appear here with live size and unit pricing. Need an immediate quote?"}
              </p>
              {searchQuery ? (
                <button
                  onClick={() => setSearchQuery("")}
                  className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium"
                >
                  Clear Search
                </button>
              ) : (
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium"
                >
                  Contact Shop Directly <ArrowRight size={16} />
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-6">
              {filteredProducts.map((product) => {
                const units = Array.from(
                  new Set(product.sizes.flatMap((s) => s.prices.map((pr) => pr.unit_name)))
                );
                return (
                  <Link
                    key={product.id}
                    to={`/products/${product.slug || product.id}`}
                    className="group bg-card rounded-xl overflow-hidden border border-border hover:shadow-lg hover:border-primary/40 transition-all duration-300 flex flex-col"
                  >
                    <div className="aspect-square bg-muted relative overflow-hidden">
                      <img
                        src={product.image_url || "/placeholder.svg"}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm sm:text-base font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                          {product.name}
                        </h3>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {product.sizes.slice(0, 3).map((sz) => (
                            <span
                              key={sz.id}
                              className="text-[10px] sm:text-[11px] bg-secondary text-foreground/80 px-1.5 py-0.5 rounded"
                            >
                              {sz.size_label}
                            </span>
                          ))}
                          {product.sizes.length > 3 && (
                            <span className="text-[10px] sm:text-[11px] text-muted-foreground px-1">
                              +{product.sizes.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-border/60">
                        <div className="text-sm sm:text-base font-bold text-primary">
                          {product.min_price !== null
                            ? `From ${formatPriceWithGst(product.min_price)}`
                            : "Contact for price"}
                        </div>
                        {units.length > 0 && (
                          <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
                            Per {units.join(" / ")}
                          </div>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default Products;
