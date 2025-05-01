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
  const { t } = useTranslation();

  const handleFloatingButtonClick = () => {
    // Add your click handler logic here
    console.log('Floating button clicked');
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Hero />
      <Features />
      <DesignShowcase 
        title={t('landing.designShowcase.title')}
        subtitle={t('landing.designShowcase.subtitle')}
      />
      <InstagramInterface 
        title={t('landing.instagramInterface.title')}
        subtitle={t('landing.instagramInterface.subtitle')}
      />
      <TechSpecs 
        title={t('landing.techSpecs.title')}
        subtitle={t('landing.techSpecs.subtitle')}
      />
      <Testimonials 
        title={t('landing.testimonials.title')}
        subtitle={t('landing.testimonials.subtitle')}
      />
      <CtaSection 
        title={t('landing.cta.title')}
        subtitle={t('landing.cta.subtitle')}
        buttonText={t('landing.cta.button')}
      />
      <ContactSection 
        title={t('landing.contact.title')}
        subtitle={t('landing.contact.subtitle')}
        formLabels={{
          name: t('landing.contact.form.name'),
          email: t('landing.contact.form.email'),
          message: t('landing.contact.form.message'),
          send: t('landing.contact.form.send')
        }}
      />
      <Footer />
      <FloatingButton onClick={handleFloatingButtonClick} />
    </div>
  );
}
