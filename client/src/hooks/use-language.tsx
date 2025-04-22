import { useState, useEffect, createContext, useContext, ReactNode } from 'react';

// Define supported languages
export type Language = 'ko' | 'en';

// Define context type
type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
};

// Create translations object
const translations: Record<Language, Record<string, string>> = {
  ko: {
    // Navigation
    'home': '홈',
    'my_posts': '내 게시물',
    'my_profile': '내 프로필',
    'login_signup': '로그인 / 가입',
    
    // Common UI
    'switch_language': '영어로 보기',
    
    // Auth Page
    'login': '로그인',
    'signup': '가입하기',
    'email': '이메일',
    'password': '비밀번호',
    'forgot_password': '비밀번호를 잊으셨나요?',
    'or': '또는',
    'continue_with_google': 'Google로 계속하기',
    
    // Post Preview
    'share_your_story': '내 이야기 공유하기',
    'profile': '프로필',
    
    // Landing Page
    'features': '기능',
    'how_it_works': '사용 방법',
    'examples': '예시',
    'contact': '문의하기',
  },
  en: {
    // Navigation
    'home': 'Home',
    'my_posts': 'My Posts',
    'my_profile': 'My Profile',
    'login_signup': 'Login / Signup',
    
    // Common UI
    'switch_language': 'View in Korean',
    
    // Auth Page
    'login': 'Login',
    'signup': 'Sign Up',
    'email': 'Email',
    'password': 'Password',
    'forgot_password': 'Forgot your password?',
    'or': 'or',
    'continue_with_google': 'Continue with Google',
    
    // Post Preview
    'share_your_story': 'Share Your Story',
    'profile': 'Profile',
    
    // Landing Page
    'features': 'Features',
    'how_it_works': 'How It Works',
    'examples': 'Examples',
    'contact': 'Contact',
  }
};

// Create the context
const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Provider component
export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>('ko'); // Korean is default
  
  // Always use Korean as the default language
  useEffect(() => {
    // Set Korean as default in localStorage if not already set
    if (!localStorage.getItem('language')) {
      localStorage.setItem('language', 'ko');
    }
    // Force Korean as default
    setLanguageState('ko');
  }, []);
  
  // Function to set language and store in localStorage
  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('language', lang);
  };
  
  // Translation function
  const t = (key: string): string => {
    return translations[language][key] || key;
  };
  
  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

// Hook to use the language context
export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};