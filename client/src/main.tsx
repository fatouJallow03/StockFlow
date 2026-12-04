import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles/global.scss";

/**
 * Finds the root element where our React
 * application will be displayed.
 */
const root = document.getElementById("root");

if (!root) {
  throw new Error("Root element not found");
}

/**
 * Starts our React application.
 *
 * StrictMode helps us find problems during development.
 * BrowserRouter allows us to navigate between pages
 * without reloading the whole website.
 */
createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);