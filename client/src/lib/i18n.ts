import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import Backend from 'i18next-http-backend';

// Initial translations to prevent missing key warnings
const resources = {
  en: {
    common: {
      "hero": {
        "title": "Create Content That Matters",
        "subtitle": "Stop stressing about what to post next. Auto Post helps you create authentic, engaging content that resonates with your audience while giving you back hours of your life every week.",
        "uploadTitle": "Express Yourself Without Stress",
        "uploadSubtitle": "Drop your photos and videos here. We'll turn them into engaging content that feels authentic to your voice."
      }
    }
  },
  ko: {
    common: {
      "hero": {
        "title": "의미 있는 콘텐츠 제작",
        "subtitle": "다음 게시물에 대한 걱정은 그만하세요. Auto Post는 여러분의 시간을 절약하면서 청중과 공감할 수 있는 진정성 있는 콘텐츠를 만들 수 있도록 도와드립니다.",
        "uploadTitle": "스트레스 없는 자기표현",
        "uploadSubtitle": "사진과 동영상을 여기에 올려주세요. 여러분의 목소리를 담은 매력적인 콘텐츠로 만들어드립니다."
      }
    }
  }
};

i18n
  .use(Backend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    debug: process.env.NODE_ENV === 'development',
    interpolation: {
      escapeValue: false,
    },
    backend: {
      loadPath: '/locales/{{lng}}/{{ns}}.json',
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
    ns: ['common'],
    defaultNS: 'common',
    react: {
      useSuspense: false
    },
    load: 'languageOnly',
    preload: ['en', 'ko']
  });

export default i18n;
