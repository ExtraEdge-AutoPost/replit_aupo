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

  // We've simplified the approach and are not using the Google Sign-In script directly
  // Instead, we're using a direct link to the Google OAuth endpoint
  useEffect(() => {
    // Nothing to set up for direct link approach
    console.log('Using simplified direct link approach for Google Sign-In');
    
    // Cleanup function (not really needed but keeping for consistency)
    return () => {
      console.log('Cleaning up Google auth component');
    };
  }, []);
  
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
          {/* Standard Google Sign-In Button - works more reliably across environments */}
          <a 
            href="/api/auth/google"
            className={`flex items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 ${className}`}
            onClick={(e) => {
              // Log that the button was clicked
              console.log('Google sign-in button clicked');
              
              // Show the user that something is happening
              toast({
                title: "Redirecting to Google",
                description: "You'll be redirected to Google to sign in.",
              });
            }}
          >
            <svg width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            {buttonText}
          </a>
          
          {/* Debug buttons to help troubleshoot */}
          <div className="mt-4 space-y-2">
            <button 
              onClick={checkEnvironment}
              className="text-xs text-blue-500 underline block w-full text-left"
            >
              Check Google Auth Environment
            </button>
            
            <div className="text-xs text-gray-600">
              <p className="font-semibold">Troubleshooting Info:</p>
              <p>Current Google Client ID: {clientId ? `${clientId.substring(0, 12)}...` : 'Not loaded'}</p>
              <p>If authentication fails, please ensure your Google Cloud Console is configured with:</p>
              <ul className="list-disc pl-5 mt-1">
                <li>Authorized JavaScript origin: <span className="font-mono text-[10px]">https://autopo.replit.app</span></li>
                <li>Authorized redirect URI: <span className="font-mono text-[10px]">https://autopo.replit.app/api/auth/google/callback</span></li>
              </ul>
            </div>
          </div>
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