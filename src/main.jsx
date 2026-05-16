import React from "react";
import { createRoot } from "react-dom/client";
import PorkPOSFrontend from "./App.jsx";
import DevicePreview from "./DevicePreview.jsx";
import "./index.css";

const searchParams = new URLSearchParams(window.location.search);
const shouldShowPreview = import.meta.env.DEV && !searchParams.has("previewFrame");
const RootComponent = shouldShowPreview ? DevicePreview : PorkPOSFrontend;

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RootComponent />
  </React.StrictMode>
);
