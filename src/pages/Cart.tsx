import { Link } from "react-router-dom";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from "lucide-react";
import Layout from "@/components/Layout";
import AnimatedSection from "@/components/AnimatedSection";
import { getCartItemKey, useCart } from "@/context/CartContext";
import { formatPriceWithGst } from "@/lib/api";

const Cart = () => {
  const { items, removeFromCart, updateQuantity, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <Layout>
        <section className="py-24 sm:py-32 bg-background">
          <div className="container mx-auto px-4 text-center">
            <ShoppingBag size={64} className="mx-auto text-muted-foreground/60 mb-5" />
            <h1 className="text-2xl sm:text-3xl font-greyhound text-foreground mb-3">
              Your Cart is Empty
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mb-7 max-w-md mx-auto">
              Browse our steel stirrups and rings, select your sizes and unit (Piece, Kg, or Ton), and add them to your cart.
            </p>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-xl font-medium hover:opacity-90 transition-opacity"
            >
              Browse Products <ArrowRight size={18} />
            </Link>
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <section className="py-10 sm:py-14 bg-gradient-to-r from-primary/5 to-secondary">
        <div className="container mx-auto px-4 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <AnimatedSection>
            <h1 className="text-3xl sm:text-4xl font-greyhound text-foreground">
              Your <span className="text-primary">Cart</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {items.length} {items.length === 1 ? "item" : "items"} selected
            </p>
          </AnimatedSection>
          <button
            onClick={clearCart}
            className="text-xs sm:text-sm text-destructive hover:underline font-medium"
          >
            Clear Cart
          </button>
        </div>
      </section>

      <section className="py-8 sm:py-12 bg-background">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-3.5">
              {items.map((item) => {
                const step = item.unitName.toLowerCase().match(/kg|ton/) ? 0.5 : 1;
                const key = getCartItemKey(item);
                const rateUnit = item.priceUnit || "Kg";
                return (
                  <div
                    key={key}
                    className="bg-card border border-border rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-4"
                  >
                    <div className="flex items-center gap-3.5 flex-1 min-w-0">
                      <Link
                        to={`/products/${item.productSlug || item.productId}`}
                        className="w-20 h-20 rounded-xl overflow-hidden bg-muted shrink-0 border border-border"
                      >
                        <img
                          src={item.imageUrl || "/placeholder.svg"}
                          alt={item.productName}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/products/${item.productSlug || item.productId}`}
                          className="font-semibold text-sm sm:text-base text-foreground hover:text-primary transition-colors line-clamp-2"
                        >
                          {item.productName}
                        </Link>
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          <span className="text-xs bg-secondary text-foreground px-2 py-0.5 rounded-md font-medium">
                            Size: {item.sizeLabel}
                          </span>
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-md font-medium">
                            {formatPriceWithGst(item.unitPrice)} / {rateUnit}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/60">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(key, item.quantity - step)}
                          aria-label="Decrease quantity"
                          className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center hover:bg-primary/10 transition-colors"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-20 text-center font-semibold text-sm text-foreground">
                          {item.quantity} {item.unitName}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(key, item.quantity + step)}
                          aria-label="Increase quantity"
                          className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center hover:bg-primary/10 transition-colors"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(key)}
                        aria-label="Remove item"
                        className="text-muted-foreground hover:text-destructive transition-colors p-2"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Order Summary Card (No Total Amount Calculation) */}
            <div className="bg-card border border-border rounded-2xl p-6 lg:sticky lg:top-24">
              <h2 className="text-xl font-greyhound text-foreground mb-4">Order Summary</h2>
              <div className="space-y-2.5 text-sm border-b border-border pb-4 mb-4">
                <div className="flex justify-between text-muted-foreground">
                  <span>Selected Items</span>
                  <span className="text-foreground font-semibold">{items.length}</span>
                </div>
                {items.map((item) => (
                  <div
                    key={getCartItemKey(item)}
                    className="flex justify-between gap-2 text-xs text-muted-foreground"
                  >
                    <span className="truncate">
                      {item.productName} ({item.sizeLabel})
                    </span>
                    <span className="shrink-0 font-medium text-foreground">
                      {item.quantity} × {item.unitName}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mb-5 leading-relaxed">
                No online payment required. Submit your order with your contact details &amp; Area/City and our team will contact you directly.
              </p>
              <Link
                to="/checkout"
                className="w-full inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3.5 rounded-xl font-medium hover:opacity-90 transition-opacity"
              >
                Proceed to Checkout <ArrowRight size={18} />
              </Link>
              <Link
                to="/products"
                className="w-full inline-flex items-center justify-center mt-3 text-sm text-muted-foreground hover:text-primary"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Cart;
