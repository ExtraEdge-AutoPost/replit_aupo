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
        "uploadSubtitle": "Drop your photos and videos here. We'll turn them into engaging content that feels authentic to your voice.",
        "howItWorks": "How It Works"
      },
      "features": {
        "title": "Powerful Features for Creative Freedom",
        "subtitle": "Everything you need to maintain an engaging social presence without the burnout.",
        "feature1": {
          "title": "Lightning Fast",
          "description": "Generate a week's worth of content in minutes, not hours."
        },
        "feature2": {
          "title": "AI-Powered",
          "description": "Smart algorithms that understand your brand voice and audience."
        },
        "feature3": {
          "title": "Time-Saving",
          "description": "Schedule your content calendar with just a few clicks."
        }
      },
      "designShowcase": {
        "title": "Rediscover your creative joy",
        "subtitle": "Remember when sharing your passion was fun? We help you reclaim that feeling by removing the stress of content creation while preserving your unique voice.",
        "features": [
          "Feel confident sharing your authentic voice with your audience",
          "Build meaningful connections instead of chasing metrics",
          "Enjoy the creative process again without the pressure"
        ]
      },
      "interface": {
        "title": "Instagram automation",
        "subtitle": "Our intuitive interface makes Instagram automation simple. Design, schedule, and post with just a few clicks.",
        "features": [
          "Intuitive design",
          "Drag-and-drop editor",
          "One-click scheduling"
        ]
      },
      "techSpecs": {
        "title": "Your content gallery",
        "subtitle": "Here's what we can create for you. Ten beautiful posts in just five seconds, ready to capture your audience's attention.",
        "specs": [
          {
            "title": "AI-Generated Images",
            "description": "Stunning visuals created specifically for your brand by our advanced AI system."
          },
          {
            "title": "Copywriting Engine",
            "description": "Compelling captions and hashtags that engage your audience and boost reach."
          },
          {
            "title": "Analytics Integration",
            "description": "See exactly how your content performs and gain insights for future posts."
          },
          {
            "title": "Smart Scheduling",
            "description": "Posts at optimal times based on when your audience is most active."
          }
        ]
      },
      "testimonials": {
        "title": "Stories of transformation",
        "subtitle": "Hear from creators who've found balance between digital presence and real life. Their stories might sound familiar.",
        "items": [
          {
            "name": "Sarah Kim",
            "position": "Content Creator",
            "content": "Auto Post gave me my weekends back. I no longer feel anxious about what to post or guilty when I miss a day. I'm more present in my actual life while still growing my online community."
          },
          {
            "name": "Ryan Jackson",
            "position": "Small Business Owner",
            "content": "The mental relief is incredible. Before Auto Post, I'd spend hours stressing over captions and hashtags. Now I can focus on running my business while maintaining an authentic presence online."
          },
          {
            "name": "Mia Patel",
            "position": "Lifestyle Creator",
            "content": "I was burning out from content creation pressure until I found Auto Post. Now I create from a place of joy and inspiration rather than obligation. My audience feels the difference."
          }
        ]
      },
      "cta": {
        "title": "Ready to reclaim your time and creativity?",
        "subtitle": "Join creators who've rediscovered their passion by eliminating content stress. Experience the joy of authentic sharing without the burnout.",
        "plan": {
          "title": "Creative Freedom Plan",
          "subtitle": "Invest in your wellbeing",
          "price": "$19",
          "period": "/month",
          "button": "Start Your Creative Journey"
        }
      },
      "contact": {
        "title": "Let's discuss your creative journey",
        "subtitle": "Struggling with content burnout? Feeling overwhelmed by social media demands? Our team understands and is here to help you find balance.",
        "form": {
          "title": "Share your story with us",
          "name": "Name",
          "email": "Email",
          "namePlaceholder": "Your name",
          "emailPlaceholder": "your@email.com"
        }
      },
      "nav": {
        "features": "Features",
        "howItWorks": "How It Works",
        "examples": "Examples",
        "contact": "Contact"
      }
    },
    upload: {
      "title": "Upload Your Content",
      "header": "Share Your Vision",
      "description": "Upload up to {maxImages} photos or videos",
      "videoLimit": "Videos should be under 180MB (about 3 minutes)",
      "dropzone": {
        "default": "Drag and drop your files here, or click to select",
        "dragging": "Drop your files here",
        "button": "Select Files"
      },
      "selectedMedia": {
        "title": "Selected Files ({count}/{max})"
      },
      "uploadButton": {
        "default": "Upload Files",
        "loading": "Uploading..."
      },
      "toast": {
        "noImages": {
          "title": "No Files Selected",
          "description": "Please select at least one file to upload"
        },
        "maxImages": {
          "title": "Too Many Files",
          "description": "You can only upload up to {maxImages} files at once"
        },
        "visualOnly": {
          "title": "Invalid File Type",
          "description": "Please upload only images or videos"
        },
        "videoLimit": {
          "title": "Video Too Large",
          "description": "Videos must be under 180MB (about 3 minutes)"
        },
        "uploadSuccess": {
          "title": "Upload Complete",
          "description": "Successfully uploaded {count} files"
        },
        "uploadError": {
          "title": "Upload Failed",
          "description": "There was an error uploading your files"
        }
      }
    },
    auth: {
      "welcome": {
        "title": "Welcome Back",
        "subtitle": "Sign in to continue your creative journey"
      },
      "tabs": {
        "login": "Login",
        "signup": "Sign Up"
      },
      "form": {
        "email": "Email",
        "password": "Password",
        "emailPlaceholder": "Enter your email",
        "passwordPlaceholder": "Enter your password"
      },
      "buttons": {
        "login": "Sign In",
        "signup": "Create Account",
        "google": "Continue with Google",
        "backToHome": "Back to Home"
      },
      "loading": {
        "login": "Signing in...",
        "signup": "Creating account..."
      },
      "toast": {
        "loginSuccess": {
          "title": "Welcome Back",
          "description": "Successfully signed in"
        },
        "loginError": {
          "title": "Login Failed",
          "description": "Unable to sign in. Please try again"
        },
        "signupSuccess": {
          "title": "Welcome",
          "description": "Account created successfully"
        },
        "signupError": {
          "title": "Sign Up Failed",
          "description": "Unable to create account. Please try again"
        },
        "googleError": {
          "title": "Google Sign In Failed",
          "description": "Unable to sign in with Google",
          "popupClosed": "Sign in window was closed",
          "popupBlocked": "Pop-up was blocked by browser",
          "cancelled": "Sign in was cancelled",
          "unauthorized": "This domain is not authorized"
        }
      },
      "terms": "By continuing, you agree to our Terms of Service and Privacy Policy"
    },
    profile: {
      "defaultUsername": "User",
      "accountInfo": {
        "title": "Account Information",
        "email": "Email Address",
        "instagram": "Instagram Account",
        "connected": "Connected",
        "notConnected": "Not Connected",
        "details": "Account Details"
      },
      "fields": {
        "username": "Username",
        "bio": "Bio"
      },
      "buttons": {
        "connect": "Connect",
        "logout": "Sign Out",
        "deleteAccount": "Delete Account"
      },
      "toast": {
        "logout": {
          "title": "Goodbye",
          "description": "Successfully signed out"
        },
        "logoutError": {
          "title": "Error",
          "description": "Failed to sign out"
        }
      }
    },
    notFound: {
      "title": "Page Not Found",
      "message": "The page you're looking for doesn't exist or has been moved"
    },
    accountSetup: {
      "title": {
        "prefix": "Let's Set Up",
        "highlight": "Your Account"
      },
      "subtitle": "Tell us a bit about yourself to get started",
      "uploadStatus": "{count, plural, one {# image uploaded} other {# images uploaded}}",
      "form": {
        "accountName": {
          "label": "Account Name",
          "placeholder": "Enter your account name"
        },
        "bio": {
          "label": "Bio",
          "placeholder": "Tell your story (optional)"
        },
        "button": {
          "default": "Complete Setup",
          "loading": "Setting up..."
        }
      },
      "toast": {
        "nameRequired": {
          "title": "Name Required",
          "description": "Please enter an account name"
        },
        "noImages": {
          "title": "No Images",
          "description": "Please upload at least one image"
        },
        "success": {
          "title": "Welcome Aboard",
          "description": "Your account is ready to go"
        },
        "error": {
          "title": "Setup Failed",
          "description": "Unable to complete setup"
        }
      },
      "noImages": "No images uploaded yet",
      "backButton": "Go Back"
    }
  },
  ko: {
    common: {
      "hero": {
        "title": "의미 있는 콘텐츠 제작",
        "subtitle": "다음 게시물에 대한 걱정은 그만하세요. Auto Post는 여러분의 시간을 절약하면서 청중과 공감할 수 있는 진정성 있는 콘텐츠를 만들 수 있도록 도와드립니다.",
        "uploadTitle": "스트레스 없는 자기표현",
        "uploadSubtitle": "사진과 동영상을 여기에 올려주세요. 여러분의 목소리를 담은 매력적인 콘텐츠로 만들어드립니다.",
        "howItWorks": "작동 방식"
      },
      "features": {
        "title": "창의적 자유를 위한 강력한 기능",
        "subtitle": "소진 없이 매력적인 소셜 미디어 존재감을 유지하는 데 필요한 모든 것.",
        "feature1": {
          "title": "번개처럼 빠른",
          "description": "몇 시간이 아닌 몇 분 만에 일주일치 콘텐츠 생성."
        },
        "feature2": {
          "title": "AI 기반",
          "description": "브랜드 톤과 청중을 이해하는 스마트 알고리즘."
        },
        "feature3": {
          "title": "시간 절약",
          "description": "몇 번의 클릭으로 콘텐츠 일정을 계획하세요."
        }
      },
      "designShowcase": {
        "title": "창작의 즐거움을 되찾으세요",
        "subtitle": "콘텐츠 공유가 즐거웠던 때를 기억하시나요? 콘텐츠 제작의 스트레스를 덜어내고 여러분만의 독특한 목소리를 유지하면서 그 느낌을 되찾을 수 있도록 도와드립니다.",
        "features": [
          "청중과 진정성 있는 목소리로 자신감 있게 소통하세요",
          "수치 추적이 아닌 의미 있는 관계를 구축하세요",
          "부담 없이 다시 창작 과정을 즐기세요"
        ]
      },
      "interface": {
        "title": "인스타그램 자동화",
        "subtitle": "직관적인 인터페이스로 인스타그램 자동화가 간단해집니다. 몇 번의 클릭으로 디자인하고, 일정을 계획하고, 게시하세요.",
        "features": [
          "직관적인 디자인",
          "드래그 앤 드롭 에디터",
          "원클릭 일정 관리"
        ]
      },
      "techSpecs": {
        "title": "콘텐츠 갤러리",
        "subtitle": "여러분을 위해 만들 수 있는 것들입니다. 단 5초 만에 청중의 관심을 사로잡을 10개의 아름다운 게시물을 만들어드립니다.",
        "specs": [
          {
            "title": "AI 생성 이미지",
            "description": "고급 AI 시스템이 브랜드에 맞춰 제작하는 멋진 비주얼"
          },
          {
            "title": "카피라이팅 엔진",
            "description": "청중의 참여를 유도하고 도달률을 높이는 매력적인 캡션과 해시태그"
          },
          {
            "title": "분석 통합",
            "description": "콘텐츠 성과를 정확히 파악하고 향후 게시물에 대한 인사이트 획득"
          },
          {
            "title": "스마트 일정 관리",
            "description": "청중이 가장 활성화된 시간대에 맞춘 게시물 일정"
          }
        ]
      },
      "testimonials": {
        "title": "변화의 이야기",
        "subtitle": "디지털 존재감과 실제 삶 사이의 균형을 찾은 크리에이터들의 이야기를 들어보세요. 이 이야기들이 익숙하게 들릴 수 있습니다.",
        "items": [
          {
            "name": "김서연",
            "position": "콘텐츠 크리에이터",
            "content": "Auto Post 덕분에 주말을 되찾았어요. 이제는 다음 게시물에 대한 불안감이나 하루를 놓쳤을 때의 죄책감이 없어요. 온라인 커뮤니티를 성장시키면서도 실제 삶에 더 충실할 수 있게 되었죠."
          },
          {
            "name": "박준호",
            "position": "소상공인",
            "content": "정신적 해방감이 놀랍습니다. Auto Post를 사용하기 전에는 캡션과 해시태그 때문에 몇 시간씩 고민했는데, 이제는 진정성 있는 온라인 존재감을 유지하면서 비즈니스 운영에 집중할 수 있어요."
          },
          {
            "name": "이미아",
            "position": "라이프스타일 크리에이터",
            "content": "Auto Post를 만나기 전까지는 콘텐츠 제작 압박감으로 번아웃을 겪고 있었어요. 이제는 의무감이 아닌 기쁨과 영감으로 창작할 수 있게 되었고, 청중들도 그 차이를 느끼고 있어요."
          }
        ]
      },
      "cta": {
        "title": "시간과 창의성을 되찾을 준비가 되셨나요?",
        "subtitle": "콘텐츠 스트레스를 없애고 열정을 되찾은 크리에이터들과 함께하세요. 번아웃 없이 진정성 있는 공유의 즐거움을 경험하세요.",
        "plan": {
          "title": "창의적 자유 플랜",
          "subtitle": "당신의 웰빙에 투자하세요",
          "price": "₩19,000",
          "period": "/월",
          "button": "창의적 여정 시작하기"
        }
      },
      "contact": {
        "title": "당신의 창의적 여정에 대해 이야기해요",
        "subtitle": "콘텐츠 번아웃으로 힘드신가요? 소셜 미디어 요구사항에 부담을 느끼시나요? 저희 팀이 이해하고 균형을 찾을 수 있도록 도와드립니다.",
        "form": {
          "title": "당신의 이야기를 들려주세요",
          "name": "이름",
          "email": "이메일",
          "namePlaceholder": "이름을 입력하세요",
          "emailPlaceholder": "your@email.com"
        }
      },
      "nav": {
        "features": "기능",
        "howItWorks": "작동 방식",
        "examples": "예시",
        "contact": "문의하기"
      }
    },
    upload: {
      "title": "콘텐츠 업로드",
      "header": "비전을 공유하세요",
      "description": "최대 {maxImages}개의 사진 또는 동영상을 업로드하세요",
      "videoLimit": "동영상은 180MB(약 3분) 미만이어야 합니다",
      "dropzone": {
        "default": "파일을 여기에 끌어다 놓거나 클릭하여 선택하세요",
        "dragging": "파일을 여기에 놓으세요",
        "button": "파일 선택"
      },
      "selectedMedia": {
        "title": "선택된 파일 ({count}/{max})"
      },
      "uploadButton": {
        "default": "파일 업로드",
        "loading": "업로드 중..."
      },
      "toast": {
        "noImages": {
          "title": "선택된 파일 없음",
          "description": "업로드할 파일을 하나 이상 선택해주세요"
        },
        "maxImages": {
          "title": "파일이 너무 많습니다",
          "description": "한 번에 최대 {maxImages}개의 파일만 업로드할 수 있습니다"
        },
        "visualOnly": {
          "title": "잘못된 파일 형식",
          "description": "이미지나 동영상만 업로드해주세요"
        },
        "videoLimit": {
          "title": "동영상이 너무 큽니다",
          "description": "동영상은 180MB(약 3분) 미만이어야 합니다"
        },
        "uploadSuccess": {
          "title": "업로드 완료",
          "description": "{count}개의 파일을 성공적으로 업로드했습니다"
        },
        "uploadError": {
          "title": "업로드 실패",
          "description": "파일 업로드 중 오류가 발생했습니다"
        }
      }
    },
    auth: {
      "welcome": {
        "title": "돌아오신 것을 환영합니다",
        "subtitle": "창작 여정을 계속하려면 로그인하세요"
      },
      "tabs": {
        "login": "로그인",
        "signup": "회원가입"
      },
      "form": {
        "email": "이메일",
        "password": "비밀번호",
        "emailPlaceholder": "이메일을 입력하세요",
        "passwordPlaceholder": "비밀번호를 입력하세요"
      },
      "buttons": {
        "login": "로그인",
        "signup": "계정 만들기",
        "google": "Google로 계속하기",
        "backToHome": "홈으로 돌아가기"
      },
      "loading": {
        "login": "로그인 중...",
        "signup": "계정 생성 중..."
      },
      "toast": {
        "loginSuccess": {
          "title": "환영합니다",
          "description": "성공적으로 로그인했습니다"
        },
        "loginError": {
          "title": "로그인 실패",
          "description": "로그인할 수 없습니다. 다시 시도해주세요"
        },
        "signupSuccess": {
          "title": "환영합니다",
          "description": "계정이 성공적으로 생성되었습니다"
        },
        "signupError": {
          "title": "회원가입 실패",
          "description": "계정을 생성할 수 없습니다. 다시 시도해주세요"
        },
        "googleError": {
          "title": "Google 로그인 실패",
          "description": "Google로 로그인할 수 없습니다",
          "popupClosed": "로그인 창이 닫혔습니다",
          "popupBlocked": "브라우저에서 팝업이 차단되었습니다",
          "cancelled": "로그인이 취소되었습니다",
          "unauthorized": "이 도메인이 인증되지 않았습니다"
        }
      },
      "terms": "계속 진행하면 서비스 약관 및 개인정보 처리방침에 동의하는 것으로 간주됩니다"
    },
    profile: {
      "defaultUsername": "사용자",
      "accountInfo": {
        "title": "계정 정보",
        "email": "이메일 주소",
        "instagram": "인스타그램 계정",
        "connected": "연결됨",
        "notConnected": "연결되지 않음",
        "details": "계정 상세"
      },
      "fields": {
        "username": "사용자 이름",
        "bio": "소개"
      },
      "buttons": {
        "connect": "연결하기",
        "logout": "로그아웃",
        "deleteAccount": "계정 삭제"
      },
      "toast": {
        "logout": {
          "title": "안녕히 가세요",
          "description": "성공적으로 로그아웃했습니다"
        },
        "logoutError": {
          "title": "오류",
          "description": "로그아웃하지 못했습니다"
        }
      }
    },
    notFound: {
      "title": "페이지를 찾을 수 없습니다",
      "message": "찾으시는 페이지가 존재하지 않거나 이동되었습니다"
    },
    accountSetup: {
      "title": {
        "prefix": "계정을",
        "highlight": "설정해보세요"
      },
      "subtitle": "시작하기 위해 자신에 대해 알려주세요",
      "uploadStatus": "{count}개의 이미지가 업로드되었습니다",
      "form": {
        "accountName": {
          "label": "계정 이름",
          "placeholder": "계정 이름을 입력하세요"
        },
        "bio": {
          "label": "소개",
          "placeholder": "자신의 이야기를 들려주세요 (선택사항)"
        },
        "button": {
          "default": "설정 완료",
          "loading": "설정 중..."
        }
      },
      "toast": {
        "nameRequired": {
          "title": "이름 필요",
          "description": "계정 이름을 입력해주세요"
        },
        "noImages": {
          "title": "이미지 없음",
          "description": "최소 한 개의 이미지를 업로드해주세요"
        },
        "success": {
          "title": "환영합니다",
          "description": "계정 설정이 완료되었습니다"
        },
        "error": {
          "title": "설정 실패",
          "description": "설정을 완료할 수 없습니다"
        }
      },
      "noImages": "아직 업로드된 이미지가 없습니다",
      "backButton": "돌아가기"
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
    ns: ['common', 'upload', 'auth', 'profile', 'notFound', 'accountSetup'],
    defaultNS: 'common',
    react: {
      useSuspense: false
    },
    load: 'languageOnly',
    preload: ['en', 'ko']
  });

export default i18n;
