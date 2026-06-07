import React from "react";
import { createRoot } from "react-dom/client";
import PorkPOSFrontend from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <PorkPOSFrontend />
  </React.StrictMode>
);
