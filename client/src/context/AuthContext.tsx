import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Define the user type
interface User {
  id: number;
  username: string;
  fullName?: string;
  email?: string;
  profilePicture?: string;
}

// Define the auth context type
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: () => void;
  logout: () => void;
  devLogin: () => void;
  checkAuthStatus: () => Promise<boolean>;
}

// Create the auth context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auth provider props
interface AuthProviderProps {
  children: ReactNode;
}

// Login Dialog Component
function LoginDialog({ isOpen, onClose, onLogin }: { 
  isOpen: boolean; 
  onClose: () => void; 
  onLogin: (username: string) => void; 
}) {
  const [username, setUsername] = useState("");
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      onLogin(username);
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Development Login</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="username" className="text-right">
                Username
              </Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="col-span-3"
                placeholder="Enter any username"
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={!username.trim()}>Login</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Create the auth provider
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false);
  const { toast } = useToast();

  // Check if the user is authenticated
  const checkAuthStatus = async (): Promise<boolean> => {
    try {
      const response = await fetch('/api/auth/status', {
        method: 'GET',
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.authenticated) {
        setUser(data.user);
        setIsAuthenticated(true);
        return true;
      } else {
        setUser(null);
        setIsAuthenticated(false);
        return false;
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
      setUser(null);
      setIsAuthenticated(false);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Login function
  const login = () => {
    // Redirect to Google OAuth
    window.location.href = '/api/auth/google';
  };

  // Development login function
  const devLogin = () => {
    setIsLoginDialogOpen(true);
  };
  
  // Handle dev login submission
  const handleDevLogin = async (username: string) => {
    try {
      const response = await fetch('/api/auth/dev-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password: 'dev-password' }),
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      
      const data = await response.json();
      setUser(data.user);
      setIsAuthenticated(true);
      setIsLoginDialogOpen(false);
      
      toast({
        title: 'Logged in',
        description: `You have been successfully logged in as ${username}`,
      });
    } catch (error) {
      console.error('Error during dev login:', error);
      toast({
        title: 'Login Error',
        description: 'Failed to log in. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // Logout function
  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'GET',
        credentials: 'include'
      });
      
      setUser(null);
      setIsAuthenticated(false);
      toast({
        title: 'Logged out',
        description: 'You have been successfully logged out.',
      });
    } catch (error) {
      console.error('Error logging out:', error);
      toast({
        title: 'Error',
        description: 'Failed to log out. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // Check auth status on mount and handle potential Google OAuth redirects
  useEffect(() => {
    const checkAuth = async () => {
      await checkAuthStatus();
      setIsLoading(false);
    };
    
    // Run the initial auth check
    checkAuth();
    
    // Check if we're returning from a Google OAuth redirect flow
    const checkForOAuthRedirect = () => {
      // Parse the current URL to see if we're coming back from an OAuth flow
      const url = new URL(window.location.href);
      const hasAuthCode = url.searchParams.has('code');
      const hasAuthError = url.searchParams.has('error');
      
      if (hasAuthCode || hasAuthError) {
        console.log('Detected potential OAuth redirect return');
        
        // If we have an error, show a toast
        if (hasAuthError) {
          const errorMessage = url.searchParams.get('error');
          toast({
            title: 'Authentication Error',
            description: `Google sign-in failed: ${errorMessage || 'Unknown error'}`,
            variant: 'destructive',
          });
        }
        
        // If we have a code, it may already be processed by the server
        if (hasAuthCode) {
          // Wait a bit to allow server-side processing to complete
          setTimeout(async () => {
            const isAuth = await checkAuthStatus();
            if (isAuth) {
              toast({
                title: 'Authentication Successful',
                description: 'You have been signed in with Google',
              });
            }
          }, 1000);
        }
        
        // Clean up the URL to remove OAuth parameters
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
      }
    };
    
    // Check for OAuth redirect
    checkForOAuthRedirect();
  }, [checkAuthStatus, toast]);

  // Context value
  const value = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
    devLogin,
    checkAuthStatus,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      <LoginDialog 
        isOpen={isLoginDialogOpen} 
        onClose={() => setIsLoginDialogOpen(false)} 
        onLogin={handleDevLogin} 
      />
    </AuthContext.Provider>
  );
}

// Create a hook to use the auth context
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}