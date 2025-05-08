import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import Backend from 'i18next-http-backend';

/**
 * i18n configuration constants
 */
const I18N_CONFIG = {
  // Default fallback language
  FALLBACK_LANGUAGE: 'en',
  
  // Production debug setting
  DEBUG: import.meta.env.DEV,
  
  // Path to locate translation files
  LOAD_PATH: '/locales/{{lng}}/{{ns}}.json',
  
  // Namespaces
  NAMESPACES: ['common', 'landing', 'auth', 'app', 'profile', 'postPreview'],
  DEFAULT_NAMESPACE: 'common',
  
  // Cache configuration
  CACHE_ENABLED: true,
  CACHE_EXPIRATION: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
};

/**
 * Initialize i18next with optimal configuration
 */
i18n
  // Load translations from backend
  .use(Backend)
  // Auto-detect user language
  .use(LanguageDetector)
  // Integrate with React
  .use(initReactI18next)
  // Initialize configuration
  .init({
    // Language settings
    fallbackLng: I18N_CONFIG.FALLBACK_LANGUAGE,
    supportedLngs: ['en', 'ko', 'ja'],
    
    // Debug settings
    debug: I18N_CONFIG.DEBUG,
    
    // Performance settings
    load: 'currentOnly', // Only load current language
    
    // Text formatting
    interpolation: {
      escapeValue: false, // React already escapes values
    },
    
    // Backend configuration
    backend: {
      loadPath: I18N_CONFIG.LOAD_PATH,
    },
    
    // Language detection settings
    detection: {
      order: ['querystring', 'localStorage', 'navigator'],
      lookupQuerystring: 'lng',
      caches: ['localStorage'],
    },
    
    // Namespace configuration
    ns: I18N_CONFIG.NAMESPACES,
    defaultNS: I18N_CONFIG.DEFAULT_NAMESPACE,
    
    // React settings
    react: {
      useSuspense: true,
    },
  });

/**
 * Change the language
 * @param language Language code to switch to
 */
export const changeLanguage = (language: string): Promise<any> => {
  return i18n.changeLanguage(language);
};

/**
 * Get the current language
 * @returns Current language code
 */
export const getCurrentLanguage = (): string => {
  return i18n.language || I18N_CONFIG.FALLBACK_LANGUAGE;
};

export default i18n;