import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";
import { startPWA } from "./pwa.js";
import { applyTheme } from "./theme.js";

applyTheme();

// Fora de /admin/ a app não pode ser instalada nem funcionar sem rede
if (location.pathname === "/admin") location.replace("/admin/" + location.search + location.hash);
else startPWA();

createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
