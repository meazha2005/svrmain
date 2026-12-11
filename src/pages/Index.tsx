import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Shield, Award, MapPin, ArrowRight, Package, Phone, MessageCircle } from "lucide-react";
import heroImage from "@/assets/hero-steel-rings.png";
import Layout from "@/components/Layout";
import AnimatedSection from "@/components/AnimatedSection";
import { apiFetch, formatPriceWithGst } from "@/lib/api";
import type { Product } from "@/types";

const branchContacts = [
  { name: "Chennai", phone: "9047111234" },
  { name: "Thisayanvilai", phone: "9710812345" },
  { name: "Vilupuram", phone: "9514971234" },
] as const;

const highlights = [
  {
    icon: Shield,
    title: "Premium Quality",
    description:
      "Manufactured with high-grade steel ensuring durability and structural strength for every construction project.",
  },
  {
    icon: Award,
    title: "21+ Years Experience",
    description:
      "Trusted by builders, engineers, and contractors across Tamil Nadu for over two decades.",
  },
  {
    icon: MapPin,
    title: "3 Branches",
    description:
      "Strategically located in Tisayanvilai, Thandalam, and Villupuram for fast dispatch and pickup.",
  },
];

const Index = () => {
  const { data: prodData, isLoading: loadingProds } = useQuery({
    queryKey: ["public-featured-products"],
    queryFn: () => apiFetch<{ products: Product[] }>("/api/products"),
  });

  const allProducts = prodData?.products ?? [];
  const featuredProducts = allProducts.filter((p) => p.is_featured).slice(0, 6);
  const displayProducts = featuredProducts.length > 0 ? featuredProducts : allProducts.slice(0, 6);

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative py-8 sm:py-12 lg:py-14 lg:min-h-[78vh] flex items-center bg-gradient-to-br from-background via-secondary to-background overflow-hidden">
        <div className="absolute inset-0 opacity-5 pointer-events-none">
          <div className="absolute top-20 right-20 w-72 sm:w-96 h-72 sm:h-96 rounded-full bg-primary blur-3xl" />
          <div className="absolute bottom-10 left-10 w-56 sm:w-72 h-56 sm:h-72 rounded-full bg-primary blur-3xl" />
        </div>
        <div className="container mx-auto px-4 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <span className="inline-block bg-primary/10 text-primary text-xs sm:text-sm font-medium px-3.5 py-1.5 rounded-full mb-4 sm:mb-5">
                  Steel Ring &amp; Stirrup Manufacturers
                </span>
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-greyhound text-foreground leading-tight mb-4 sm:mb-5"
              >
                Building Stronger <span className="text-primary">Foundations</span> with Premium Steel Rings
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-base sm:text-lg text-muted-foreground mb-5 sm:mb-6 max-w-xl"
              >
                Sri Vinayaga Rings manufactures precision-engineered stirrups and steel rings in multiple sizes. Order online by piece, kg, or ton.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="flex flex-col sm:flex-row gap-3 sm:gap-4"
              >
                <Link
                  to="/products"
                  className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3.5 rounded-xl font-medium hover:opacity-90 transition-opacity shadow-sm"
                >
                  Shop Products <ArrowRight size={18} />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center gap-2 border-2 border-primary text-primary px-6 py-3.5 rounded-xl font-medium hover:bg-primary hover:text-primary-foreground transition-colors"
                >
                  Bulk Quote / Contact Us
                </Link>
              </motion.div>

              {/* Branch Contacts (Call & WhatsApp) */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.35 }}
                className="mt-6 bg-card/90 backdrop-blur-sm border border-border rounded-2xl p-3.5 sm:p-4 shadow-sm"
              >
                <div className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5 flex items-center gap-1.5">
                  <MapPin size={13} className="text-primary shrink-0" />
                  Our Branches — Call or WhatsApp Direct
                </div>
                <div className="space-y-2">
                  {branchContacts.map((branch) => (
                    <div
                      key={branch.name}
                      className="flex items-center justify-between gap-2 bg-background/80 border border-border/80 rounded-xl px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-foreground leading-tight">
                          {branch.name}
                        </div>
                        <a
                          href={`tel:+91${branch.phone}`}
                          className="text-sm sm:text-base font-bold text-primary hover:underline tracking-tight"
                        >
                          {branch.phone}
                        </a>
                      </div>
                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <a
                          href={`tel:+91${branch.phone}`}
                          aria-label={`Call ${branch.name} branch`}
                          className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-xs font-semibold transition-colors"
                        >
                          <Phone size={13} />
                          <span>Call</span>
                        </a>
                        <a
                          href={`https://wa.me/91${branch.phone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp ${branch.name} branch`}
                          className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-[#25D366] text-white hover:opacity-90 text-xs font-semibold transition-opacity shadow-sm"
                        >
                          <MessageCircle size={13} />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="hidden lg:block mt-4 lg:mt-0"
            >
              <img
                src={heroImage}
                alt="Steel rings and stirrups for construction"
                className="w-full max-w-sm lg:max-w-md mx-auto rounded-2xl shadow-xl object-cover"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Highlights */}
      <section className="py-14 sm:py-20 bg-background">
        <div className="container mx-auto px-4 lg:px-8">
          <AnimatedSection>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-greyhound text-center text-foreground mb-8 sm:mb-12">
              Why Choose <span className="text-primary">Sri Vinayaga Rings</span>?
            </h2>
          </AnimatedSection>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8">
            {highlights.map((item, i) => (
              <AnimatedSection key={item.title} delay={i * 0.1}>
                <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 text-center hover:shadow-lg hover:border-primary/30 transition-all duration-300 group h-full">
                  <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <item.icon className="text-primary" size={26} />
                  </div>
                  <h3 className="text-xl font-greyhound text-foreground mb-2">{item.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{item.description}</p>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-14 sm:py-20 bg-secondary">
        <div className="container mx-auto px-4 lg:px-8">
          <AnimatedSection>
            <div className="flex items-center justify-between mb-8 sm:mb-10">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-greyhound text-foreground">
                Featured <span className="text-primary">Products</span>
              </h2>
              <Link
                to="/products"
                className="text-primary font-medium text-sm hover:underline flex items-center gap-1"
              >
                View All <ArrowRight size={16} />
              </Link>
            </div>
          </AnimatedSection>

          {loadingProds ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-card rounded-xl border border-border p-4 animate-pulse">
                  <div className="aspect-square bg-muted rounded-lg mb-4" />
                  <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : displayProducts.length === 0 ? (
            <div className="bg-card border border-border rounded-2xl p-8 sm:p-12 text-center">
              <Package size={44} className="mx-auto text-primary/70 mb-3" />
              <h3 className="text-xl font-greyhound text-foreground mb-2">
                Product Catalog Updating Soon
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
                Our online catalog is being updated with live prices. Contact us directly for immediate orders, custom ring sizes, and bulk quotes.
              </p>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-2.5 rounded-lg text-sm font-medium hover:opacity-90"
              >
                Request Custom Quote <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
              {displayProducts.map((product, i) => (
                <AnimatedSection key={product.id} delay={i * 0.05}>
                  <Link to={`/products/${product.slug || product.id}`} className="block group h-full">
                    <div className="bg-card rounded-xl overflow-hidden border border-border hover:shadow-lg hover:border-primary/30 transition-all duration-300 h-full flex flex-col">
                      <div className="aspect-square bg-muted flex items-center justify-center overflow-hidden">
                        <img
                          src={product.image_url || "/placeholder.svg"}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                      </div>
                      <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="text-sm sm:text-lg font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                            {product.name}
                          </h3>
                          <p className="text-xs text-muted-foreground mt-1">
                            {product.sizes.length} {product.sizes.length === 1 ? "size" : "sizes"} available
                          </p>
                        </div>
                        <div className="mt-3 pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                          <span className="text-sm sm:text-base font-bold text-primary">
                            {product.min_price !== null
                              ? `From ${formatPriceWithGst(product.min_price)}`
                              : "Price on request"}
                          </span>
                          <span className="text-xs font-medium text-foreground/70 group-hover:text-primary hidden sm:inline">
                            Select Size →
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </AnimatedSection>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-14 sm:py-20 bg-primary">
        <div className="container mx-auto px-4 lg:px-8 text-center">
          <AnimatedSection>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-greyhound text-primary-foreground mb-4">
              Ready to Build Stronger?
            </h2>
            <p className="text-primary-foreground/85 mb-7 max-w-lg mx-auto text-sm sm:text-base">
              Get in touch with us for bulk ton orders, custom stirrup dimensions, and competitive wholesale pricing.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3">
              <Link
                to="/products"
                className="inline-flex items-center justify-center gap-2 bg-background text-primary px-7 py-3.5 rounded-xl font-medium hover:bg-background/90 transition-colors"
              >
                Order Online <ArrowRight size={18} />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-2 border-2 border-primary-foreground text-primary-foreground px-7 py-3.5 rounded-xl font-medium hover:bg-primary-foreground hover:text-primary transition-colors"
              >
                Get a Quote
              </Link>
            </div>
          </AnimatedSection>
        </div>
      </section>
    </Layout>
  );
};

export default Index;
