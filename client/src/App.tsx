// src/App.tsx
import { useEffect, useState } from "react";
import { Switch, Route, useLocation } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import AccountSetup from "@/pages/AccountSetup";
import PostPreview from "@/pages/PostPreview";
import UploadImages from "@/pages/UploadImages";
import Auth from "@/pages/Auth";
import Profile from "@/pages/Profile";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { auth } from "./pages/Firebase";
import { useTranslation } from "react-i18next";

function Router({ user }: { user: User | null }) {
  const [location, setLocation] = useLocation();
  const { i18n } = useTranslation();

  useEffect(() => {
    if (location === "/") {
      const userInfo = sessionStorage.getItem("userInfo") || user;
      if (userInfo) {
        setLocation("/post-preview");
      }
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
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [firebaseInitialized, setFirebaseInitialized] =
    useState<boolean>(false);
  const { i18n } = useTranslation();

  useEffect(() => {
    // Initialize i18n
    if (!i18n.isInitialized) {
      i18n.init();
    }
  }, [i18n]);

  useEffect(() => {
    // Check if Firebase auth is available
    if (auth) {
      setFirebaseInitialized(true);
      const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        if (currentUser) {
          sessionStorage.setItem("userInfo", JSON.stringify(currentUser));
        } else {
          sessionStorage.removeItem("userInfo");
        }
      });

      return () => unsubscribe();
    } else {
      console.warn(
        "Firebase auth is not initialized. Checking for cached user info.",
      );
      // If Firebase is not initialized, try to load user from sessionStorage
      const cachedUser = sessionStorage.getItem("userInfo");
      if (cachedUser) {
        try {
          const parsedUser = JSON.parse(cachedUser);
          setUser(parsedUser);
        } catch (error) {
          console.error("Failed to parse cached user:", error);
          sessionStorage.removeItem("userInfo");
        }
      }
    }
  }, []);

  const handleLogout = () => {
    if (!auth) {
      console.warn(
        "Firebase auth is not initialized. Removing user from session.",
      );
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
  };

  return (
    <QueryClientProvider client={queryClient}>
      <Router user={user} />
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
