import { MessageCircle, Phone } from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "react-router-dom";
import { PRIMARY_SUPPORT_PHONE } from "@/lib/contacts";

const WhatsAppButton = () => {
  const { pathname } = useLocation();
  // On mobile, pages with sticky bottom action bars or prominent checkout CTAs avoid floating button overlap
  const hideOnMobile =
    pathname.startsWith("/products/") ||
    pathname === "/cart" ||
    pathname === "/checkout" ||
    pathname.startsWith("/order-success");

  return (
    <div
      className={`fixed bottom-20 right-3 md:bottom-6 md:right-6 z-40 flex-col gap-2.5 items-center ${
        hideOnMobile ? "hidden md:flex" : "flex"
      }`}
    >
      <motion.a
        href={`tel:+91${PRIMARY_SUPPORT_PHONE}`}
        className="bg-[#0088cc] text-white p-3 md:p-3.5 rounded-full shadow-lg hover:shadow-xl transition-shadow"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        aria-label="Call Sri Vinayaga Rings"
      >
        <Phone className="w-5 h-5 md:w-6 md:h-6" />
      </motion.a>
      <motion.a
        href={`https://wa.me/91${PRIMARY_SUPPORT_PHONE}`}
        target="_blank"
        rel="noopener noreferrer"
        className="bg-[#25D366] text-white p-3 md:p-3.5 rounded-full shadow-lg hover:shadow-xl transition-shadow"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle className="w-5 h-5 md:w-6 md:h-6" />
      </motion.a>
    </div>
  );
};

export default WhatsAppButton;
