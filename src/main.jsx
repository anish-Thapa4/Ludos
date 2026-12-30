// Lock the deployment base before routing, then mount React before optional analytics.
import { Boundary } from "./Recovery.jsx";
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
import { startEvents } from "./utils/appEvents.js";

const base = document.querySelector("base");
base.href = base.href;
createRoot(document.getElementById("root")).render(
  <Boundary>
    <App />
  </Boundary>,
);
startEvents();
void import("./app/gestures.js");
function preloadMatch() {
  Promise.all([
    import("./app/AppDialogs.jsx"),
    import("./components/MatchPage.jsx"),
  ]).catch(() => {
    /* Offline. Retry on demand. */
  });
}
if (window.requestIdleCallback)
  window.requestIdleCallback(preloadMatch, { timeout: 3000 });
else setTimeout(preloadMatch, 1400);
