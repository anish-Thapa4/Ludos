import { App } from "./App.jsx";
import { createRoot } from "react-dom/client";
import "./styles/global.css";
import "virtual:forma-core.css";
import "./styles/motion.css";
import "./styles/dashboard.css";
import "./styles/matchday.css";

// Resolve relative assets against the deployment directory even after pushState.
const base = document.querySelector("base");
base.href = base.href;
createRoot(document.getElementById("root")).render(<App />);
