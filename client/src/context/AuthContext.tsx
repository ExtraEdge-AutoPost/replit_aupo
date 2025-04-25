import React, { createContext, useState, useContext, useEffect, useCallback, ReactNode } from 'react';
import { apiRequest } from '@/lib/queryClient'; // Correct the import path for apiRequest
import { signOut } from 'firebase/auth';
import { auth } from '@/pages/Firebase'; // Adjust path if needed

// Define the shape of the user data you expect
interface User {
  id: number;
  username: string;
  email?: string;
  profilePicture?: string | null; // Add profile picture field
  instagramAccountId?: number | null; // Add instagram account ID
  instagramAccount?: any | null; // Add embedded instagram account info (or define a stricter type)
  // Add other relevant user fields
}

// Define the shape of the context value
interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  isLoading: boolean; // To track initial auth check
  login: (credentials: Record<string, any>) => Promise<boolean>; // Adjust credentials type as needed
  logout: () => void;
  refetchUser: () => Promise<void>; // Add refetchUser function type
  // Add signup function if needed
}

// Create the context with a default value
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Define the props for the provider
interface AuthProviderProps {
  children: ReactNode;
}

// Create the AuthProvider component
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true); // Start loading initially

  // Function to check token and fetch user data
  const initializeAuth = useCallback(async () => {
    setIsLoading(true);
    const token = localStorage.getItem('authToken');
    if (token) {
      try {
        console.log("AuthProvider: Token found, fetching user data...");
        const response = await apiRequest<{ success: boolean; user?: User }>('GET', '/api/users/me');
        if (response.success && response.user) {
          setUser(response.user);
          setIsAuthenticated(true);
          console.log("AuthProvider: User authenticated.");
        } else {
          // Token might be invalid/expired, or user not found
          console.log("AuthProvider: Failed to fetch user with token, clearing token.");
          localStorage.removeItem('authToken');
          setUser(null);
          setIsAuthenticated(false);
          // Let handleApiError in apiRequest handle redirection if it was 401/403
        }
      } catch (error) {
        // Network error or other issue during fetch
        console.error("AuthProvider: Error during initial auth fetch:", error);
        localStorage.removeItem('authToken'); // Clear token on error
        setUser(null);
        setIsAuthenticated(false);
      }
    } else {
      // No token found
      setUser(null);
      setIsAuthenticated(false);
      console.log("AuthProvider: No token found.");
    }
    setIsLoading(false);
  }, []);

  // Run initialization check on mount
  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // Login function
  const login = async (credentials: Record<string, any>): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await apiRequest<{ success: boolean; token?: string; user?: User; error?: string }>(
        'POST',
        '/api/login',
        credentials
      );

      if (response.success && response.token && response.user) {
        localStorage.setItem('authToken', response.token);
        setUser(response.user);
        setIsAuthenticated(true);
        setIsLoading(false);
        console.log("AuthProvider: Login successful.");
        return true;
      } else {
        // Login failed on backend
        setIsLoading(false);
        console.log("AuthProvider: Login failed (backend response).");
        throw new Error(response.error || 'Login failed');
      }
    } catch (error) {
      // Network error or error from apiRequest
      console.error("AuthProvider: Login error:", error);
      localStorage.removeItem('authToken'); // Ensure token is cleared on failed login attempt
      setUser(null);
      setIsAuthenticated(false);
      setIsLoading(false);
      return false;
    }
  };

  // Logout function
  const logout = useCallback(() => {
    console.log("AuthProvider: Logging out...");
    localStorage.removeItem('authToken');
    localStorage.removeItem('userInfo'); // Clear any other related info
    sessionStorage.removeItem('accountInfo');
    sessionStorage.removeItem('uploadedImages');
    setUser(null);
    setIsAuthenticated(false);

    // Sign out from Firebase if necessary
    if (auth && auth.currentUser) {
      signOut(auth).catch(err => console.error("Firebase sign out error:", err));
    }
  }, []);

  // Expose initializeAuth as refetchUser
  const refetchUser = initializeAuth;

  // Value provided by the context
  const value = {
    isAuthenticated,
    user,
    isLoading,
    login,
    logout,
    refetchUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook to use the AuthContext
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}; 