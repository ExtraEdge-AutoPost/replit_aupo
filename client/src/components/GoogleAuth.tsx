import { useEffect, useRef, useState, useCallback } from 'react';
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
  const [error, setError] = useState<string | null>(null);
  
  // Function to handle token validation on the server
  const handleGoogleResponse = useCallback(async (response: any) => {
    console.log('Google Sign-In Response received', { 
      hasCredential: !!response?.credential,
      responseType: typeof response,
    });
    
    try {
      if (!response?.credential) {
        console.error('No credential in Google response:', response);
        setError('No credential received from Google.');
        toast({
          title: "Authentication Error",
          description: "No credential received from Google.",
          variant: "destructive",
        });
        return;
      }
      
      console.log('Sending token to backend for verification');
      
      // Send the ID token to your backend
      const result = await fetch('/api/auth/google/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: response.credential }),
        credentials: 'include'
      });
      
      console.log('Backend response status:', result.status);
      
      if (result.ok) {
        const data = await result.json();
        console.log('Authentication successful:', data);
        setError(null);
        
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
        const errorData = await result.text();
        console.error('Token validation failed:', errorData);
        setError(`Server error: ${result.status}`);
        throw new Error(`Failed to validate token: ${result.status} ${errorData}`);
      }
    } catch (error) {
      console.error('Authentication error:', error);
      
      // Set a generic error message if one isn't already set
      setError('Failed to authenticate with Google. Please try again.');
      
      toast({
        title: "Authentication Error",
        description: "Failed to sign in with Google. Please try again.",
        variant: "destructive",
      });
    }
  }, [toast, setError, checkAuthStatus, onSuccess]);

  useEffect(() => {
    // Define the callback function for Google Sign-In
    window.onGoogleSignIn = handleGoogleResponse;
    
    // Debug Google client ID from environment
    console.log('Google Client ID status:', 
      import.meta.env.VITE_GOOGLE_CLIENT_ID ? 'Present (value hidden)' : 'Missing');
      
    // Load the Google Sign-In API script
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    
    // Add error handler for script loading
    script.onerror = () => {
      console.error('Failed to load Google Sign-In script');
      setError('Failed to load Google authentication.');
      toast({
        title: "Authentication Error",
        description: "Failed to load Google authentication services. Please try again later.",
        variant: "destructive",
      });
    };
    
    document.body.appendChild(script);
    
    // Cleanup
    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
      
      // Properly clean up the global function
      if (window.onGoogleSignIn) {
        // Reassign with a dummy function rather than undefined
        window.onGoogleSignIn = (response: any) => {
          console.log('Sign-in function was cleaned up');
        };
      }
    };
  }, [handleGoogleResponse, toast, setError]);
  
  // Function to test environment configuration
  const checkEnvironment = useCallback(() => {
    // Fetch environment information from the server
    fetch('/api/auth/env-info')
      .then(res => res.json())
      .then(data => {
        console.log('Environment information:', data);
        toast({
          title: "Environment Info",
          description: "Check your console for environment details.",
        });
      })
      .catch(err => {
        console.error('Failed to fetch environment info:', err);
        toast({
          title: "Error",
          description: "Failed to fetch environment information.",
          variant: "destructive",
        });
      });
  }, [toast]);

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
      
      {/* Error message */}
      {error && (
        <div className="mt-2 text-red-500 text-sm">
          <p>{error}</p>
          <button 
            onClick={checkEnvironment}
            className="text-blue-500 underline text-xs mt-1"
          >
            Check Environment
          </button>
        </div>
      )}
    </div>
  );
}