import { useTranslation } from "react-i18next";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import Features from "@/components/landing/Features";
import DesignShowcase from "@/components/landing/DesignShowcase";
import InstagramInterface from "@/components/landing/InstagramInterface";
import TechSpecs from "@/components/landing/TechSpecs";
import Testimonials from "@/components/landing/Testimonials";
import CtaSection from "@/components/landing/CtaSection";
import ContactSection from "@/components/landing/ContactSection";
import Footer from "@/components/landing/Footer";
import { FloatingButton } from "@/components/ui/floating-button";

export default function Home() {
  const handleFloatingButtonClick = () => {
    console.log("Floating button clicked");
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Hero />
      <Features />
      <DesignShowcase />
      <InstagramInterface />
      <TechSpecs />
      <Testimonials />
      <CtaSection />
      <ContactSection />
      <Footer />
      <FloatingButton onClick={handleFloatingButtonClick} />
    </div>
  );
}
