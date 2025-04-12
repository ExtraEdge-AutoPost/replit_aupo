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

function Router({ user }: { user: User | null }) {
  const [location, setLocation] = useLocation();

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

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        sessionStorage.setItem("userInfo", JSON.stringify(currentUser));
      } else {
        sessionStorage.removeItem("userInfo");
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = () => {
    signOut(auth)
      .then(() => {
        console.log("로그아웃 성공");
      })
      .catch((err) => {
        console.error("로그아웃 실패:", err);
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
