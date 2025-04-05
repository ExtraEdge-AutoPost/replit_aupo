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
  const [clientId, setClientId] = useState<string | null>(null);
  const [isLoadingClientId, setIsLoadingClientId] = useState<boolean>(true);
  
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

  // Fetch the client ID from the server
  useEffect(() => {
    if (import.meta.env.VITE_GOOGLE_CLIENT_ID) {
      // If the client ID is set via env var, use it directly
      setClientId(import.meta.env.VITE_GOOGLE_CLIENT_ID as string);
      setIsLoadingClientId(false);
      return;
    }

    // Otherwise, fetch from API
    setIsLoadingClientId(true);
    fetch('/api/auth/google-client-id')
      .then(res => {
        if (!res.ok) {
          throw new Error(`Failed to fetch Google client ID: ${res.status}`);
        }
        return res.json();
      })
      .then(data => {
        if (data.googleClientId) {
          console.log('Fetched Google Client ID from server');
          setClientId(data.googleClientId);
        } else {
          console.error('No Google Client ID provided by server');
          setError('Authentication configuration error: No Google Client ID available');
        }
      })
      .catch(err => {
        console.error('Error fetching Google Client ID:', err);
        setError('Failed to load authentication configuration. Please try again later.');
        toast({
          title: "Configuration Error",
          description: "Failed to load Google authentication configuration.",
          variant: "destructive",
        });
      })
      .finally(() => {
        setIsLoadingClientId(false);
      });
  }, [toast]);

  // Set up Google Sign-In once we have the client ID
  useEffect(() => {
    // If client ID is still loading or not available, don't proceed
    if (isLoadingClientId || !clientId) {
      return;
    }
    
    console.log('Setting up Google Sign-In with Client ID');
    
    // Define the callback function for Google Sign-In
    window.onGoogleSignIn = handleGoogleResponse;
    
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
  }, [handleGoogleResponse, toast, setError, clientId, isLoadingClientId]);
  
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
      {isLoadingClientId ? (
        <div className="flex items-center justify-center h-10 w-full mb-2">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-900"></div>
          <span className="ml-2 text-sm text-gray-600">Loading authentication...</span>
        </div>
      ) : clientId ? (
        <>
          {/* Google Sign-In Button Container */}
          <div 
            id="g_id_onload"
            data-client_id={clientId}
            data-callback="onGoogleSignIn"
            data-auto_prompt="false"
            data-context="signin"
            data-ux_mode="redirect"
            data-login_uri="https://d8f1a05e-e1ae-4420-af47-45215c875af5-00-1smqf3ttnvnen.kirk.replit.dev/api/auth/google/callback"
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
        </>
      ) : (
        <div className="text-red-500 text-sm mb-2">
          Google authentication is unavailable. Please try again later.
        </div>
      )}
      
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