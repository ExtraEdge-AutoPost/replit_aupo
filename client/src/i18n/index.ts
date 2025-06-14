import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import Backend from "i18next-http-backend";

// i18n 설정 상수
const I18N_CONFIG = {
  FALLBACK_LANGUAGE: "ko", // 기본 언어
  DEBUG: import.meta.env.DEV,
  LOAD_PATH: "/locales/{{lng}}/{{ns}}.json",
  NAMESPACES: [
    "home",
    "auth",
    "profile",
    "navbar",
    "postPreview",
    "uploadImages",
    "ui",
    "others",
    "accountSetup",
  ],
  DEFAULT_NAMESPACE: "home",
  CACHE_ENABLED: true,
  CACHE_EXPIRATION: 7 * 24 * 60 * 60 * 1000, // 7일
};

// i18n 초기화
i18n
  .use(Backend) // 백엔드에서 번역 파일 로드
  .use(LanguageDetector) // 언어 자동 감지
  .use(initReactI18next) // React에 연결
  .init({
    fallbackLng: I18N_CONFIG.FALLBACK_LANGUAGE,
    supportedLngs: ["ko", "en"],
    debug: I18N_CONFIG.DEBUG,
    load: "currentOnly", // 현재 언어만 로딩
    interpolation: {
      escapeValue: false, // React가 자동 escape
    },
    backend: {
      loadPath: I18N_CONFIG.LOAD_PATH,
    },
    detection: {
      order: ["querystring", "localStorage", "navigator"],
      lookupQuerystring: "lng",
      caches: ["localStorage"],
    },
    ns: I18N_CONFIG.NAMESPACES,
    defaultNS: I18N_CONFIG.DEFAULT_NAMESPACE,
    react: {
      useSuspense: true,
    },
  });

// 언어 변경 함수
export const changeLanguage = (language: string): Promise<any> => {
  return i18n.changeLanguage(language);
};

// 현재 언어 가져오기
export const getCurrentLanguage = (): string => {
  return i18n.language || I18N_CONFIG.FALLBACK_LANGUAGE;
};

export default i18n;
