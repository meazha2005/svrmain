import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, ShoppingCart, PackageSearch, Home, ShoppingBag, Image, PhoneCall } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/context/CartContext";

const navLinks = [
  { name: "Home", path: "/" },
  { name: "About Us", path: "/about" },
  { name: "Products", path: "/products" },
  { name: "Gallery", path: "/gallery" },
  { name: "Track Order", path: "/track-order" },
  { name: "Contact Us", path: "/contact" },
];

const mobileTabLinks = [
  { name: "Home", path: "/", icon: Home },
  { name: "Shop", path: "/products", icon: ShoppingBag },
  { name: "Cart", path: "/cart", icon: ShoppingCart, isCart: true },
  { name: "Gallery", path: "/gallery", icon: Image },
  { name: "Contact", path: "/contact", icon: PhoneCall },
];

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { totalLines } = useCart();

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-md border-b border-border shadow-sm">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <img src="/logo.png" alt="SVR Logo" className="h-10 sm:h-12 lg:h-14 w-auto shrink-0" />
              <div className="flex flex-col items-center text-center leading-none">
                <span className="font-greyhound text-[22px] sm:text-3xl lg:text-4xl text-primary tracking-wide whitespace-nowrap">
                  sri vinayaga rings
                </span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <div className="hidden lg:flex items-center gap-7">
              {navLinks.map((link) => {
                const active = location.pathname === link.path || (link.path === "/products" && location.pathname.startsWith("/products"));
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`text-sm font-medium transition-colors duration-200 hover:text-primary ${
                      active
                        ? "text-primary border-b-2 border-primary pb-1"
                        : "text-foreground/75"
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
              <Link
                to="/cart"
                className="relative inline-flex items-center gap-2 rounded-full bg-secondary hover:bg-primary/10 px-4 py-2 text-sm font-medium text-foreground transition-colors"
              >
                <ShoppingCart size={18} className="text-primary" />
                <span>Cart</span>
                {totalLines > 0 && (
                  <span className="bg-primary text-primary-foreground text-xs min-w-5 h-5 px-1.5 rounded-full flex items-center justify-center font-semibold">
                    {totalLines}
                  </span>
                )}
              </Link>
            </div>

            {/* Mobile Right */}
            <div className="flex items-center gap-1 lg:hidden">
              <Link
                to="/track-order"
                aria-label="Track Order"
                className="hidden sm:inline-flex p-2 text-foreground/70 hover:text-primary transition-colors"
              >
                <PackageSearch size={21} />
              </Link>
              <Link
                to="/cart"
                aria-label="Cart"
                className="relative p-2 text-foreground/70 hover:text-primary transition-colors"
              >
                <ShoppingCart size={22} />
                {totalLines > 0 && (
                  <span className="absolute top-0.5 right-0.5 bg-primary text-primary-foreground text-[11px] min-w-5 h-5 px-1 rounded-full flex items-center justify-center font-semibold">
                    {totalLines}
                  </span>
                )}
              </Link>
              <button
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Toggle Menu"
                className="p-2 text-foreground hover:text-primary transition-colors"
              >
                {isOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer Nav */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="lg:hidden overflow-hidden bg-background border-t border-border shadow-lg"
            >
              <div className="container mx-auto px-4 py-4 flex flex-col gap-2">
                {navLinks.map((link) => {
                  const active = location.pathname === link.path;
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      onClick={() => setIsOpen(false)}
                      className={`py-3 px-4 rounded-xl text-sm font-medium transition-colors ${
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground/80 hover:bg-muted"
                      }`}
                    >
                      {link.name}
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Mobile Bottom App-Style Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-md border-t border-border shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
        <div className="grid grid-cols-5 h-16">
          {mobileTabLinks.map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(tab.path);
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <div className="relative">
                  <Icon size={20} strokeWidth={active ? 2.4 : 2} />
                  {tab.isCart && totalLines > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 bg-primary text-primary-foreground text-[10px] min-w-4 h-4 px-1 rounded-full flex items-center justify-center font-bold">
                      {totalLines}
                    </span>
                  )}
                </div>
                <span>{tab.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
};

export default Navbar;
