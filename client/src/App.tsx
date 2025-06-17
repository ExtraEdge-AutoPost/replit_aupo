// src/App.tsx
import { useEffect, useState, useCallback } from "react";
import { Switch, Route, useLocation } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";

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
import AdminLogin from "@/admin/AdminLogin";

// Auth and internationalization
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { auth } from "./pages/Firebase";
import { useTranslation } from "react-i18next";
import { DragDropProvider } from "@/contexts/DragDropContext";

/**
 * Routes configuration component
 * Handles navigation based on user authentication state
 */
function Router({ user }: { user: User | null }) {
  const [location, setLocation] = useLocation();
  const { i18n } = useTranslation();

  // Redirect to post preview page if user is logged in and on the home page
  useEffect(() => {
    if (location === "/" && user) {
      setLocation("/post-preview");
    } else {
      setLocation(location);
    }
  }, [location, setLocation, user]);

  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/account-setup" component={AccountSetup} />
      <Route path="/post-preview" component={PostPreview} />
      <Route path="/upload-images" component={UploadImages} />
      <Route path="/auth" component={Auth} />
      <Route path="/profile" component={Profile} />
      <Route path="/ai-assistant" component={AIAssistant} />
      <Route path="/connect-meta" component={ConnectMetaPage} />
      <Route path="/admin" component={AdminLogin} />
      <Route component={NotFound} />
    </Switch>
  );
}

/**
 * Main application component
 * Manages authentication state and initialization
 */
function App() {
  // State management
  const [user, setUser] = useState<User | null>(null);
  const [firebaseInitialized, setFirebaseInitialized] = useState(false);
  const { i18n } = useTranslation();

  // Initialize internationalization
  useEffect(() => {
    if (!i18n.isInitialized) {
      i18n.init();
    }
  }, [i18n]);

  // Load user from cache if available
  const loadCachedUser = useCallback(() => {
    const cachedUser = sessionStorage.getItem("userInfo");
    console.log(`Cached user: ${cachedUser}`);
    if (cachedUser) {
      try {
        const parsedUser = JSON.parse(cachedUser);
        setUser(parsedUser);
      } catch (error) {
        console.error("Failed to parse cached user:", error);
        sessionStorage.removeItem("userInfo");
      }
    }
  }, []);

  // Set up Firebase authentication
  useEffect(() => {
    if (auth) {
      setFirebaseInitialized(true);

      // Subscribe to authentication state changes
      const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);

        // Update session storage
        if (currentUser) {
          sessionStorage.setItem("userInfo", JSON.stringify(currentUser));
        } else {
          sessionStorage.removeItem("userInfo");
        }
      });

      // Clean up subscription
      return () => unsubscribe();
    } else {
      console.warn("Firebase auth not initialized, using cached user info");
      loadCachedUser();
    }
  }, [loadCachedUser]);

  // Handle user logout
  const handleLogout = useCallback(() => {
    if (!auth) {
      console.warn("Firebase auth not initialized, manually clearing session");
      sessionStorage.removeItem("userInfo");
      setUser(null);
      return;
    }

    signOut(auth)
      .then(() => {
        console.log("Logout successful");
        sessionStorage.removeItem("userInfo");
      })
      .catch((err) => {
        console.error("Logout failed:", err);
      });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <DragDropProvider>
        <Router user={user} />
        <Toaster />
      </DragDropProvider>
    </QueryClientProvider>
  );
}

export default App;
