import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { FloatingButton } from "@/components/ui/floating-button";

/**
 * ConnectMetaPage component
 * Allows users to connect their Meta account to enable Instagram posting
 */
export default function ConnectMetaPage() {
  const [location, setLocation] = useLocation();
  const { t } = useTranslation('common');

  const handleConnectAccount = () => {
    // This would be replaced with actual Meta/Instagram OAuth flow
    // For now, we'll just redirect back to post-preview
    alert(t('connectMeta.connectingInfo'));
    setLocation("/post-preview");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50 flex flex-col">
      <main className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full mx-auto text-center">
          <h1 className="text-2xl md:text-3xl font-bold mb-6 bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
            {t('connectMeta.title', 'To post on Instagram, please link your Meta account.')}
          </h1>
          
          <div className="mb-10 flex justify-center">
            <img 
              src="/assets/meta-link.svg" 
              alt="Connect Meta and Instagram" 
              className="w-full max-w-xs h-auto"
            />
          </div>
          
          <Button
            onClick={handleConnectAccount}
            className="bg-gradient-to-r from-pink-500 to-purple-500 text-sm md:text-base h-11 w-full max-w-xs"
          >
            {t('connectMeta.connectButton', 'Connect Account')}
          </Button>
          
          <p className="mt-6 text-gray-500 text-sm">
            {t('connectMeta.privacyNote', 'We only request permissions needed to post content on your behalf.')}
          </p>
        </div>
      </main>
      <FloatingButton />
    </div>
  );
}