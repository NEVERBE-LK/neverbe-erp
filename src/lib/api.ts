import axios from "axios";
import { clearERPAuth, getERPToken } from "@/lib/authToken";

const API_BASE_URL = (import.meta.env.PROD ? "https://api.neverbe.lk" : "http://localhost:8080");

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Track whether we're already handling a 401 to prevent cascading logouts
let isLoggingOut = false;

// Request interceptor — inject Go JWT bearer token
api.interceptors.request.use(
  async (config) => {
    const token = getERPToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Let the browser set the correct Content-Type for FormData (multipart/form-data with boundary)
    if (!(config.data instanceof FormData)) {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor — handle errors and auto-logout on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const url = String(error.config?.url || "");
    const isAuthAttempt = url.includes("/auth/login") || url.includes("/auth/verify");

    if (status === 401 && !isAuthAttempt && !isLoggingOut) {
      isLoggingOut = true;
      console.warn("[Auth] Session expired or invalid — signing out");
      clearERPAuth();
      window.dispatchEvent(new CustomEvent("neverbe-erp-unauthorized"));
      isLoggingOut = false;
    }

    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      "Network error";
    console.error("[API Error]", message);
    return Promise.reject(new Error(message));
  },
);

export default api;
