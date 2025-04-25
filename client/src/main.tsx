import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./lib/i18n";
import { AuthProvider } from "./context/AuthContext";
// import { QueryClientProvider } from "@tanstack/react-query";
// import { queryClient } from "./lib/queryClient";
// import { Suspense } from "react";

const root = createRoot(document.getElementById("root")!); 

root.render(
  <React.StrictMode>
    {/* Simplify: Only AuthProvider wrapping App */}
    <AuthProvider>
       <App />
    </AuthProvider>
  </React.StrictMode>
);
