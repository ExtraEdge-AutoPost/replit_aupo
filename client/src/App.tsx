// src/App.tsx
import { useEffect, useState, useCallback } from "react";
import { Switch, Route, useLocation } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { useAuth } from "./context/AuthContext"; // Import useAuth

// Page components
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import AccountSetup from "@/pages/AccountSetup";
import PostPreview from "@/pages/PostPreview";
import UploadImages from "@/pages/UploadImages";
import Auth from "@/pages/Auth";
import Profile from "@/pages/Profile";
import AIAssistant from "@/pages/AIAssistant";
import ConnectMetaPage from "@/pages/ConnectMetaPage";

// Auth and internationalization (Firebase parts might be removed if useAuth handles everything)
// import { onAuthStateChanged, signOut, User } from "firebase/auth";
// import { auth } from "./pages/Firebase";
import { useTranslation } from "react-i18next";

/**
 * Routes configuration component
 * Handles navigation based on user authentication state from context
 */
function Router() { // No longer needs isAuthenticated prop
  const { isAuthenticated, isLoading } = useAuth(); // Get auth state from context
  const [location, setLocation] = useLocation();
  const { i18n } = useTranslation();

  useEffect(() => {
    // Wait for auth check to complete before redirecting
    if (isLoading) return;

    // Redirect logged-in users from home to post-preview
    if (location === "/" && isAuthenticated) {
      setLocation("/post-preview");
    }
    // Redirect unauthenticated users trying to access protected routes to /auth
    const protectedRoutes = ["/account-setup", "/post-preview", "/upload-images", "/profile", "/ai-assistant", "/connect-meta"];
    if (!isAuthenticated && protectedRoutes.includes(location)) {
      console.log(`Router: Redirecting unauthenticated user from ${location} to /auth`);
      setLocation(`/auth?returnUrl=${encodeURIComponent(location)}`);
    }
  }, [location, setLocation, isAuthenticated, isLoading]);

  // Optional: Show loading indicator while checking auth
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-gray-300 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <Switch>
      {/* Public Routes */}
      <Route path="/" component={Home} />
      <Route path="/auth" component={Auth} />
      
      {/* Protected Routes - Consider wrapping them or checking auth inside */}
      {/* Alternatively, the redirect logic above handles unauthorized access */} 
      <Route path="/account-setup" component={AccountSetup} />
      <Route path="/post-preview" component={PostPreview} />
      <Route path="/upload-images" component={UploadImages} />
      <Route path="/profile" component={Profile} />
      <Route path="/ai-assistant" component={AIAssistant} />
      <Route path="/connect-meta" component={ConnectMetaPage} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

/**
 * Main application component
 * Auth state is now managed by AuthProvider
 */
function App() {
  const { i18n } = useTranslation();
  // Auth state (isAuthenticated, user, isLoading, login, logout) comes from AuthProvider
  // No need for local useState for auth here

  useEffect(() => {
    if (!i18n.isInitialized) {
      i18n.init(); // Keep i18n initialization
    }
  }, [i18n]);

  // The initializeAuth logic is now inside AuthProvider
  // The handleLogout logic is now inside AuthProvider (accessed via useAuth().logout)

  return (
    <QueryClientProvider client={queryClient}>
      <Router />
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
