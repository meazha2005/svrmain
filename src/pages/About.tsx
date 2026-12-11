import Layout from "@/components/Layout";
import AnimatedSection from "@/components/AnimatedSection";
import { Building2, Target, Eye, MapPin, Phone, Mail } from "lucide-react";
import factoryImg from "@/assets/factory.png";
import store1Img from "@/assets/store1.png";
import store2Img from "@/assets/store2.jpeg";

const allLocations = [
  {
    name: "Sri Vinayaga Rings - Tisayanvilai (Tirunelveli District)",
    description:
      "Our Tisayanvilai facility serves as both our primary manufacturing hub and a direct sales outlet. Equipped with modern CNC bending machines, automated cutting systems, and quality testing equipment, we produce over 10,000+ steel rings and stirrups daily while also supplying contractors and builders directly from the facility. Every product meets BIS standards for construction-grade steel.",
    address: "Puthantharuvai Road, Arasoor I, Tamil Nadu 628656",
    phone: "+91 97108 12345",
    email: "srivinayagarings1982@gmail.com",
    image: factoryImg,
    mapSrc:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3947.5871851692737!2d77.9041818!3d8.343749700000002!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3b047f003ba973f5%3A0xd45d51f00680098!2sSRI%20VINAYAGA%20RINGS!5e0!3m2!1sen!2sin!4v1776585056466!5m2!1sen!2sin",
  },
  {
    name: "Sri Vinayaga Rings - Thandalam",
    description:
      "Our Thandalam branch combines in-house manufacturing with a full-scale retail outlet, serving contractors, builders, and individual customers. Products are made on-site and available same-day in all standard sizes, with expert advice from our team and bulk pricing for large orders.",
    address: "Plot no: 48&49, Arakonam Road, Rajalakshmi Nagar, Part 2, Sriperumbudur, Thandalam - 602105",
    phone: "+91 90471 11234",
    email: "srivinayagarings1982@gmail.com",
    image: store1Img,
    mapSrc:
      "https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d14676.674926957174!2d79.9846123064289!3d13.013430488311062!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMTPCsDAxJzAyLjciTiA3OcKwNTknMjEuNCJF!5e0!3m2!1sen!2sin!4v1776665226322!5m2!1sen!2sin",
  },
  {
    name: "Sri Vinayaga Rings - Villupuram",
    description:
      "Our Villupuram branch operates as both a manufacturing unit and sales outlet, catering to the growing construction demand in the region. Rings and stirrups are produced on-site in standard and custom sizes, with quick turnaround and bulk pricing for large orders. Visit us for quality products and personalized service.",
    address: "No 6&7, SR Nagar, Panayapuram, Villupuram, 605601",
    phone: "+91 95149 71234",
    email: "srivinayagarings1982@gmail.com",
    image: store2Img,
    mapSrc:
      "https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d542.3114049950069!2d79.5270376279443!3d12.005886889224676!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zMTLCsDAwJzIyLjciTiA3OcKwMzEnMzYuOCJF!5e0!3m2!1sen!2sin!4v1776665150750!5m2!1sen!2sin",
  },
];

const About = () => {
  return (
    <Layout>
      <section className="py-14 sm:py-20 bg-gradient-to-r from-primary/5 to-secondary">
        <div className="container mx-auto px-4 lg:px-8">
          <AnimatedSection>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-greyhound text-foreground mb-4">
              About <span className="text-primary">Us</span>
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl">
              Sri Vinayaga Rings has been a trusted name in steel ring manufacturing for construction, serving builders and contractors across Tamil Nadu.
            </p>
          </AnimatedSection>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-background">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {[
              {
                icon: Building2,
                title: "Our Story",
                text: "Founded with a vision to supply the best steel rings for the construction industry, Sri Vinayaga Rings has grown from a single unit to 3 branches across Tamil Nadu, serving hundreds of satisfied clients.",
              },
              {
                icon: Target,
                title: "Our Mission",
                text: "To deliver precision-engineered steel stirrups and rings that meet the highest standards of quality and safety, supporting the growth of India's construction sector.",
              },
              {
                icon: Eye,
                title: "Our Vision",
                text: "To become the most trusted steel ring manufacturer in South India, expanding our reach while maintaining uncompromising quality and customer satisfaction.",
              },
            ].map((item, i) => (
              <AnimatedSection key={item.title} delay={i * 0.1}>
                <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 h-full hover:shadow-lg hover:border-primary/30 transition-all duration-300">
                  <item.icon className="text-primary mb-4" size={32} />
                  <h3 className="text-xl font-greyhound text-foreground mb-3">{item.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{item.text}</p>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-secondary">
        <div className="container mx-auto px-4 lg:px-8">
          <AnimatedSection>
            <div className="flex items-center gap-3 mb-8 sm:mb-10">
              <MapPin className="text-primary shrink-0" size={28} />
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-greyhound text-foreground">
                Our <span className="text-primary">Locations</span>
              </h2>
            </div>
          </AnimatedSection>

          <div className="space-y-8 sm:space-y-12">
            {allLocations.map((location, i) => (
              <AnimatedSection key={location.name} delay={i * 0.1}>
                <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
                  <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className={`aspect-video lg:aspect-auto ${i % 2 === 1 ? "lg:order-2" : ""}`}>
                      <img
                        src={location.image}
                        alt={location.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-6 sm:p-8 flex flex-col justify-center">
                      <h3 className="text-xl sm:text-2xl font-greyhound text-foreground mb-3 sm:mb-4">
                        {location.name}
                      </h3>
                      <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-5">
                        {location.description}
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-start gap-3 text-sm">
                          <MapPin size={16} className="text-primary shrink-0 mt-0.5" />
                          <span className="text-muted-foreground">{location.address}</span>
                        </div>
                        <div className="flex items-center gap-3 text-sm">
                          <Phone size={16} className="text-primary shrink-0" />
                          <a
                            href={`tel:${location.phone.replace(/\s+/g, "")}`}
                            className="text-foreground font-medium hover:text-primary transition-colors"
                          >
                            {location.phone}
                          </a>
                        </div>
                        <div className="flex items-center gap-3 text-sm">
                          <Mail size={16} className="text-primary shrink-0" />
                          <a
                            href={`mailto:${location.email}`}
                            className="text-muted-foreground hover:text-primary transition-colors break-all"
                          >
                            {location.email}
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="h-56 sm:h-72 lg:h-80 border-t border-border">
                    <iframe
                      src={location.mapSrc}
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      title={location.name}
                    />
                  </div>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default About;
