import { useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';

declare global {
  interface Window {
    gapi: any;
    google: any;
    onGoogleSignIn: (response: any) => void;
  }
}

interface GoogleAuthProps {
  onSuccess?: () => void;
  buttonText?: string;
  className?: string;
}

export default function GoogleAuth({ onSuccess, buttonText = "Sign in with Google", className = "" }: GoogleAuthProps) {
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { checkAuthStatus } = useAuth();
  
  // Function to handle token validation on the server
  const handleGoogleResponse = async (response: any) => {
    try {
      // Send the ID token to your backend
      const result = await fetch('/api/auth/google/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: response.credential }),
        credentials: 'include'
      });
      
      if (result.ok) {
        // Check auth status to update context
        await checkAuthStatus();
        toast({
          title: "Success",
          description: "You've been successfully signed in!",
        });
        
        // Call the success callback if provided
        if (onSuccess) {
          onSuccess();
        }
      } else {
        throw new Error('Failed to validate token');
      }
    } catch (error) {
      console.error('Authentication error:', error);
      toast({
        title: "Authentication Error",
        description: "Failed to sign in with Google. Please try again.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    // Define the callback function for Google Sign-In
    window.onGoogleSignIn = handleGoogleResponse;
    
    // Load the Google Sign-In API script
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
    
    // Cleanup
    return () => {
      document.body.removeChild(script);
      // Properly clean up the global function
      if (window.onGoogleSignIn) {
        // Reassign with a dummy function rather than undefined
        window.onGoogleSignIn = (response: any) => {
          console.log('Sign-in function was cleaned up');
        };
      }
    };
  }, []);

  return (
    <div className={className}>
      {/* Google Sign-In Button Container */}
      <div 
        id="g_id_onload"
        data-client_id={import.meta.env.VITE_GOOGLE_CLIENT_ID}
        data-callback="onGoogleSignIn"
        data-auto_prompt="false"
      />
      <div 
        className="g_id_signin"
        data-type="standard"
        data-size="large"
        data-theme="outline"
        data-text="sign_in_with"
        data-shape="rectangular"
        data-logo_alignment="left"
      />
    </div>
  );
}