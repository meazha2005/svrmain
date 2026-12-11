import { Link } from "react-router-dom";
import { Phone, Mail, MapPin, ShieldCheck, MessageCircle } from "lucide-react";
import { BRANCH_CONTACTS } from "@/lib/contacts";

const Footer = () => {
  return (
    <footer className="bg-foreground text-background pb-20 md:pb-0">
      <div className="container mx-auto px-4 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <div className="bg-white rounded-xl px-4 py-2.5 inline-flex shadow-sm mb-4">
              <img src="/logo.png" alt="Sri Vinayaga Rings Logo" className="h-24 w-auto" />
            </div>
            <p className="text-background/65 text-sm leading-relaxed">
              Leading manufacturer of high-quality steel rings and stirrups for construction and building industries across Tamil Nadu. Order online by piece, bundle, kg, or ton.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-greyhound text-primary mb-4">Quick Links</h4>
            <div className="grid grid-cols-2 gap-2">
              {[
                { name: "Home", path: "/" },
                { name: "About Us", path: "/about" },
                { name: "Products", path: "/products" },
                { name: "Gallery", path: "/gallery" },
                { name: "Track Order", path: "/track-order" },
                { name: "Contact Us", path: "/contact" },
                { name: "Cart", path: "/cart" },
              ].map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className="text-background/65 hover:text-primary text-sm transition-colors py-1"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-greyhound text-primary mb-4">Contact Info</h4>
            <div className="flex flex-col gap-3 text-sm text-background/65">
              <div className="space-y-2.5">
                {BRANCH_CONTACTS.map((branch) => (
                  <div key={branch.name} className="flex items-start gap-2">
                    <Phone size={15} className="text-primary mt-0.5 shrink-0" />
                    <div className="leading-snug">
                      <div className="font-medium text-background">{branch.name}</div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <a
                          href={`tel:+91${branch.phone}`}
                          className="hover:text-primary transition-colors"
                        >
                          {branch.phone}
                        </a>
                        <a
                          href={`https://wa.me/91${branch.phone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp ${branch.name} branch`}
                          className="inline-flex items-center gap-1 text-xs text-[#25D366] hover:underline"
                        >
                          <MessageCircle size={12} />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <a
                href="mailto:srivinayagarings1982@gmail.com"
                className="flex items-center gap-2 hover:text-primary transition-colors break-all"
              >
                <Mail size={16} className="text-primary shrink-0" />
                <span>srivinayagarings1982@gmail.com</span>
              </a>
              <div className="flex items-start gap-2">
                <MapPin size={16} className="text-primary mt-0.5 shrink-0" />
                <span>Chennai • Thisayanvilai • Vilupuram, Tamil Nadu, India</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-background/50 pt-1">
                <ShieldCheck size={15} className="text-primary shrink-0" />
                <span>Direct Order Placement &amp; Dispatch Across Tamil Nadu</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-background/10 mt-8 pt-6 text-center text-xs text-background/45">
          © {new Date().getFullYear()} Sri Vinayaga Rings. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
