import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import ko from '@/locales/ko.json';
import en from '@/locales/en.json';

i18n
  .use(LanguageDetector) // 자동 언어 감지
  .use(initReactI18next) // react-i18next 연결
  .init({
    resources: {
      en: { translation: en },
      ko: { translation: ko },
    },
    fallbackLng: 'ko', // 디폴트 언어
    interpolation: {
      escapeValue: false, // react에서 XSS 방어는 자동 처리
    },
  });

export default i18n;
