import { useEffect } from "react";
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

function Router() {
  const [location, setLocation] = useLocation();

  // Check if user is logged in and redirect to post-preview if on home page
  useEffect(() => {
    if (location === '/') {
      const userInfo = sessionStorage.getItem("userInfo");
      if (userInfo) {
        // User is logged in, redirect to post-preview
        setLocation('/post-preview');
      }
    }
  }, [location, setLocation]);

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
  return (
    <QueryClientProvider client={queryClient}>
      <Router />
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
