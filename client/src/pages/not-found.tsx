import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FloatingButton } from "@/components/ui/floating-button";
import { Link } from "wouter";
import { useEffect, useState } from "react";

export default function NotFound() {
  const { t } = useTranslation('notFound');
  const [userInfo, setUserInfo] = useState<any>(null);
  
  // Effect to get user info from session storage
  useEffect(() => {
    const storedUserInfo = sessionStorage.getItem("userInfo");
    if (storedUserInfo) {
      try {
        const parsedUserInfo = JSON.parse(storedUserInfo);
        setUserInfo(parsedUserInfo);
      } catch (error) {
        console.error("Error parsing user info", error);
      }
    }
  }, []);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50">
      {/* Logo in the top left */}
      <Link href={userInfo ? "/post-preview" : "/"}>
        <div className="absolute left-6 top-6 text-xl font-semibold flex items-center cursor-pointer">
          <div className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
            Auto Post
          </div>
        </div>
      </Link>
      
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
          </div>

          <p className="mt-4 text-sm text-gray-600">
            {t('message')}
          </p>
        </CardContent>
      </Card>
      <FloatingButton />
    </div>
  );
}
