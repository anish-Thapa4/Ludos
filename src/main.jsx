// Lock the deployment base before routing, then start analytics and mount React.
import { App } from "./App.jsx";
import { createRoot } from "react-dom/client";
import "./styles/global.css";
import "virtual:forma-core.css";
import "./styles/motion.css";
import "./styles/interaction-motion.css";
import "./styles/dashboard.css";
import "./styles/dashboard-details.css";
import "./styles/navigation-icons.css";
import "./styles/feedback.css";
import { read, save } from "./utils/storage.js";
import { initAnalytics, planVisit, trackEvent } from "./utils/analytics.mjs";

// Resolve relative assets against the deployment directory even after pushState.
const base = document.querySelector("base");
base.href = base.href;
if (initAnalytics("ludos")) {
  const visit = planVisit(read("analytics"));
  save("analytics", visit.state);
  visit.events.forEach((event) => trackEvent(event));
}
createRoot(document.getElementById("root")).render(<App />);
