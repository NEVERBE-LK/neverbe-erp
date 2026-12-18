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

    if ((config.method || "get").toLowerCase() === "get" && !config.timeout) {
      config.timeout = 15000;
    }

    // Let the browser set the correct Content-Type for FormData (multipart/form-data with boundary)
    if (!(config.data instanceof FormData)) {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor — handle errors, retry transient GET drops, and auto-logout on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const reqConfig = error.config as (typeof error.config & { __networkRetried?: boolean }) | undefined;
    const isGet = (reqConfig?.method || "get").toLowerCase() === "get";
    const isCancelled = error?.code === "ERR_CANCELED" || reqConfig?.signal?.aborted;
    if (!error.response && reqConfig && isGet && !reqConfig.__networkRetried && !isCancelled) {
      reqConfig.__networkRetried = true;
      return api(reqConfig);
    }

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

    const retryAfterRaw = error.response?.headers?.["retry-after"];
    const retryAfterSec = retryAfterRaw ? parseInt(String(retryAfterRaw), 10) : NaN;
    const baseMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      "Network error";
    const message =
      status === 429 && Number.isFinite(retryAfterSec) && retryAfterSec > 0
        ? `${baseMessage} (Retry in ${retryAfterSec}s)`
        : baseMessage;
    console.error(`[API Error${status ? ` ${status}` : ""}]`, message);
    const enhancedError = new Error(message) as Error & {
      status?: number;
      retryAfter?: number;
      isRegionBlocked?: boolean;
      response?: unknown;
    };
    enhancedError.status = status;
    enhancedError.response = error.response;
    if (status === 403 && error.response?.data?.code === "REGION_BLOCKED") {
      enhancedError.isRegionBlocked = true;
    }
    if (Number.isFinite(retryAfterSec) && retryAfterSec > 0) {
      enhancedError.retryAfter = retryAfterSec;
    }
    return Promise.reject(enhancedError);
  },
);

export default api;
