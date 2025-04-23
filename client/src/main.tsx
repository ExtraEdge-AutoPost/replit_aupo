import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./lib/i18n";
import { I18nextProvider } from "react-i18next";
import i18n from "./lib/i18n";

const root = createRoot(document.getElementById("root")!);

root.render(
  <I18nextProvider i18n={i18n}>
    <App />
  </I18nextProvider>
);
