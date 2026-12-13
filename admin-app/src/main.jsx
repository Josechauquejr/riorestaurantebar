import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";
import { startPWA } from "./pwa.js";

startPWA();

createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
