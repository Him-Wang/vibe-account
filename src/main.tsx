import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { setStorageErrorHandler } from "./lib/storage";
import { toast } from "./lib/ui";
import "./styles.css";
import "../tokens.css";
import "./candy.css";

// A write that never reached the disk used to fail silently, so the UI said
// "记好了" over an empty store. Surface it once, wherever it happens.
setStorageErrorHandler((err) => {
  toast(err.message);
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register the service worker so the app can start offline; it is optional and
// failure only costs the offline cache.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* offline cache unavailable — the app still works while online */
    });
  });
}
