import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FcGoogle } from 'react-icons/fc';
import { useToast } from '@/hooks/use-toast';

interface GoogleAuthProps {
  onLoginSuccess?: () => void;
  buttonText?: string;
  className?: string;
}

const GoogleAuth: React.FC<GoogleAuthProps> = ({ 
  onLoginSuccess, 
  buttonText = "Continue with Google", 
  className = "" 
}) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = () => {
    setIsLoading(true);
    
    // In development mode, we're just redirecting to the Google auth endpoint
    // which is handled by our modified auth.ts file
    window.location.href = '/api/auth/google';
  };

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleLogin}
      disabled={isLoading}
      className={`w-full flex items-center justify-center gap-2 ${className}`}
    >
      <FcGoogle className="h-5 w-5" />
      {isLoading ? "Connecting..." : buttonText}
    </Button>
  );
};

export default GoogleAuth;