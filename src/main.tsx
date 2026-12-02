import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import App from "./App";
import "./index.css";

const container = document.getElementById("root")!;

const app = (
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </HelmetProvider>
  </StrictMode>
);

if (container.hasChildNodes()) {
  // Page was prerendered at build time: drop the static head tags (React
  // re-inserts and manages them from <Helmet>) and hydrate the existing HTML.
  document.head
    .querySelectorAll("[data-prerender]")
    .forEach((el) => el.remove());
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
