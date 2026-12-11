import { useState } from "react";
import { Phone, Mail, MapPin, Send, MessageCircle } from "lucide-react";
import Layout from "@/components/Layout";
import AnimatedSection from "@/components/AnimatedSection";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";

const Contact = () => {
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    subject: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.message.trim()) {
      toast({
        title: "Missing Fields",
        description: "Name, Phone, and Message are required.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      await apiFetch("/api/contact", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || null,
          subject: form.subject.trim() || null,
          message: form.message.trim(),
        }),
      });

      toast({
        title: "Message Sent!",
        description: "Thank you for contacting Sri Vinayaga Rings. We'll respond shortly.",
      });
      setForm({ name: "", phone: "", email: "", subject: "", message: "" });
    } catch (err) {
      toast({
        title: "Failed to Send",
        description: err instanceof Error ? err.message : "Please try again or call us directly.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <section className="py-12 sm:py-16 bg-gradient-to-r from-primary/5 to-secondary">
        <div className="container mx-auto px-4 lg:px-8">
          <AnimatedSection>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-greyhound text-foreground mb-3">
              Contact <span className="text-primary">Us</span>
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl">
              Have questions about ring sizes, wholesale rates, or bulk orders? Send us a message or call directly.
            </p>
          </AnimatedSection>
        </div>
      </section>

      <section className="py-10 sm:py-14 bg-background">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Form */}
            <AnimatedSection>
              <div className="bg-card border border-border rounded-2xl p-6 sm:p-8">
                <h2 className="text-2xl font-greyhound text-foreground mb-6">
                  Send us a Message
                </h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block">
                        Name <span className="text-destructive">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="w-full border border-border rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block">
                        Phone <span className="text-destructive">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={30}
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className="w-full border border-border rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
                        placeholder="+91 XXXXX XXXXX"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block">
                        Email
                      </label>
                      <input
                        type="email"
                        maxLength={191}
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="w-full border border-border rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
                        placeholder="your@email.com (optional)"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block">
                        Subject
                      </label>
                      <input
                        type="text"
                        maxLength={200}
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        className="w-full border border-border rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
                        placeholder="Bulk order / Custom size"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">
                      Message <span className="text-destructive">*</span>
                    </label>
                    <textarea
                      required
                      rows={4}
                      maxLength={2500}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      className="w-full border border-border rounded-xl px-4 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                      placeholder="Tell us the ring size, quantity (piece/bundle/kg/ton), and delivery location..."
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-primary text-primary-foreground py-3.5 rounded-xl font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {loading ? "Sending..." : (<>Send Message <Send size={18} /></>)}
                  </button>
                </form>
              </div>
            </AnimatedSection>

            {/* Contact Info */}
            <AnimatedSection delay={0.1}>
              <div className="space-y-5">
                <div className="bg-card border border-border rounded-2xl p-6 sm:p-8">
                  <h2 className="text-2xl font-greyhound text-foreground mb-6">Get in Touch</h2>
                  <div className="space-y-5">
                    <a
                      href="tel:+919514971234"
                      className="flex items-center gap-4 group"
                    >
                      <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <Phone size={18} className="text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Primary Phone</p>
                        <p className="font-semibold text-foreground group-hover:text-primary transition-colors">
                          +91 9514971234
                        </p>
                      </div>
                    </a>
                    <a
                      href="mailto:srivinayagarings1982@gmail.com"
                      className="flex items-center gap-4 group"
                    >
                      <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <Mail size={18} className="text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Email</p>
                        <p className="font-semibold text-foreground group-hover:text-primary transition-colors break-all">
                          srivinayagarings1982@gmail.com
                        </p>
                      </div>
                    </a>
                    <div className="flex items-start gap-4">
                      <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <MapPin size={18} className="text-primary" />
                      </div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <p className="font-semibold text-foreground">3 Tamil Nadu Branches</p>
                        <p>• Tisayanvilai (Tirunelveli): +91 97108 12345</p>
                        <p>• Thandalam (Sriperumbudur): +91 90471 11234</p>
                        <p>• Villupuram: +91 95149 71234</p>
                      </div>
                    </div>
                  </div>
                </div>

                <a
                  href="https://wa.me/919514971234"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2.5 bg-[#25D366] text-white py-4 px-6 rounded-2xl font-medium hover:opacity-95 transition-opacity shadow-sm"
                >
                  <MessageCircle size={20} />
                  Chat Directly on WhatsApp
                </a>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Contact;
