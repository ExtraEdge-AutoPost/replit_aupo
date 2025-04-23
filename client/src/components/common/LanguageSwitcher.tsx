import { useTranslation } from 'react-i18next';
import { Button } from "@/components/ui/button";

const LanguageSwitcher = () => {
  const { i18n, t } = useTranslation();

  const toggleLanguage = () => {
    const newLang = i18n.language === 'en' ? 'ko' : 'en';
    i18n.changeLanguage(newLang);
  };

  return (
    <Button
      onClick={toggleLanguage}
      variant="ghost"
      className="text-sm font-medium transition-colors hover:text-primary"
    >
      {i18n.language === 'en' ? t('footer.switchToKorean') : t('footer.switchToEnglish')}
    </Button>
  );
};

export default LanguageSwitcher; 