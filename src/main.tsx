import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "@/lib/store";
import GlobalProvider from "@/components/GlobalProvider";
import { ConfirmationDialogProvider } from "@/contexts/ConfirmationDialogContext";
import { Toaster } from "react-hot-toast";
import { ConfigProvider, theme as antdThemeHelper } from "antd";
import App from "./App";
import "./index.css";

import { SettingsProvider } from "@/contexts/SettingsContext";
import { reloadOnceForChunkError } from "@/utils/chunkRetry";

if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    reloadOnceForChunkError();
  });
}

if (typeof document !== "undefined") {
  document.documentElement.classList.remove("dark");
  document.documentElement.classList.add("light");
  document.documentElement.dataset.theme = "light";
  try {
    localStorage.removeItem("erp-theme");
  } catch {
    // Ignore storage access errors
  }
}

const AntdAppWrapper = () => {
  return (
    <ConfigProvider
      theme={{
        algorithm: antdThemeHelper.defaultAlgorithm,
        token: {
          colorPrimary: "#0a0a0a",
          colorPrimaryHover: "#262626",
          colorPrimaryActive: "#000000",
          colorSuccess: "#10b981",
          controlOutline: "rgba(10, 10, 10, 0.08)",
          fontFamily:
            "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          borderRadius: 10,
        },
        components: {
          Input: {
            activeBorderColor: "#0a0a0a",
            hoverBorderColor: "#a1a1aa",
            activeShadow: "0 0 0 2px rgba(10, 10, 10, 0.08)",
          },
          Select: {
            colorPrimary: "#0a0a0a",
            colorPrimaryHover: "#262626",
            activeBorderColor: "#0a0a0a",
            hoverBorderColor: "#a1a1aa",
          },
          Pagination: {
            itemActiveBg: "#0a0a0a",
            colorPrimary: "#ffffff",
          },
        },
      }}
    >
      <GlobalProvider>
        <SettingsProvider>
          <ConfirmationDialogProvider>
            <Toaster position="top-right" />
            <App />
          </ConfirmationDialogProvider>
        </SettingsProvider>
      </GlobalProvider>
    </ConfigProvider>
  );
};

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <AntdAppWrapper />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
);
