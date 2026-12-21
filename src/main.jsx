import "@fontsource/gamja-flower/latin-400.css";
import "@fontsource/gaegu/latin-700.css";
import { App } from "./App.jsx";
import { createRoot } from "react-dom/client";
import "./styles/global.css";
import "./styles/motion.css";
import "./styles/dashboard.css";
import "./styles/matchday.css";
import "./styles/glass.css";
// Resolve relative assets against the deployment directory even after pushState.
const base = document.querySelector("base");
base.href = base.href;
createRoot(document.getElementById("root")).render(<App />);
