import { Switch, Route } from "wouter";
import { AuthProvider } from "./context/AuthContext";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import AccountSetup from "@/pages/AccountSetup";
import PostPreview from "@/pages/PostPreview";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/account-setup" component={AccountSetup} />
      <Route path="/post-preview" component={PostPreview} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
