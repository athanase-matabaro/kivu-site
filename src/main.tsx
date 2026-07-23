import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "./styles.css";
import "./components/ui.css";
import App from "./App";

// HashRouter: GitHub Pages has no server-side rewrite, so hash routing keeps
// deep links working without a 404 fallback.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
