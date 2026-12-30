import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { hideChallengerName } from "./game/challenge";
import { initAnalytics } from "./lib/analytics";

// Order matters: the name leaves the address before the first page_view is recorded.
hideChallengerName();
initAnalytics();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
