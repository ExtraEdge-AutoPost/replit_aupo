// src/App.tsx
import { useEffect } from "react";
import { Switch, Route } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import { useTranslation } from "react-i18next";

// Page components
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Auth from "@/pages/Auth";

// Simple temporary version to get the app running
function App() {
  const { i18n } = useTranslation();

  useEffect(() => {
    if (!i18n.isInitialized) {
      i18n.init(); // Keep i18n initialization
    }
  }, [i18n]);

  return (
    <>
      <Switch>
        {/* Public Routes */}
        <Route path="/" component={Home} />
        <Route path="/auth" component={Auth} />
        
        {/* Fallback for all other routes */}
        <Route component={NotFound} />
      </Switch>
      <Toaster />
    </>
  );
}

export default App;
