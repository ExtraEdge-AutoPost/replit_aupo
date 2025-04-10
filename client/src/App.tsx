import { Switch, Route } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import AccountSetup from "@/pages/AccountSetup";
import PostPreview from "@/pages/PostPreview";
import StreakPage from "@/pages/StreakPage";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/account-setup" component={AccountSetup} />
      <Route path="/post-preview" component={PostPreview} />
      <Route path="/streak/:userId" component={StreakPage} />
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
