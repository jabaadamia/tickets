import axios, { AxiosError, AxiosRequestConfig } from "axios";

interface RefreshTokenResponse {
  accessToken: string;
}

interface ExtendedAxiosRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

interface RefreshSubscriber {
  resolve: (token: string) => void;
  reject: (error: Error) => void;
}

const AUTH_NO_REFRESH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/register-organizer",
  "/auth/refresh-token",
  "/auth/verify",
  "/auth/resend-verification",
  "/auth/logout",
];

let isRefreshing = false;
let refreshSubscribers: RefreshSubscriber[] = [];

function subscribeTokenRefresh(
  resolve: (token: string) => void,
  reject: (error: Error) => void
): void {
  refreshSubscribers.push({ resolve, reject });
}

function onRefreshed(token: string): void {
  refreshSubscribers.forEach(({ resolve }) => resolve(token));
  refreshSubscribers = [];
}

function onRefreshFailed(error: Error): void {
  refreshSubscribers.forEach(({ reject }) => reject(error));
  refreshSubscribers = [];
}

function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("accessToken");
}

function setAccessToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("accessToken", token);
    window.dispatchEvent(new CustomEvent("auth:token-refreshed", { detail: token }));
  }
}

function clearAccessToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem("accessToken");
  }
}

function notifyAuthLogout(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth:logout"));
  }
}

function redirectToLogin(): void {
  if (typeof window !== "undefined" && !window.location.pathname.startsWith("/auth/")) {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `/auth/login?next=${next}`;
  }
}

export const apiBaseURL =
  typeof window === "undefined"
    ? process.env.NEXT_INTERNAL_API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:8080/api"
    : process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

export const mediaBaseURL = (
  process.env.NEXT_PUBLIC_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") ||
  "http://localhost:8080"
).replace(/\/$/, "");

export function resolveMediaUrl(path?: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${mediaBaseURL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; error?: string }
      | Record<string, string>
      | string
      | undefined;
    if (typeof data === "string" && data.trim()) {
      return data.trim();
    }
    if (data && typeof data === "object") {
      if ("message" in data && typeof data.message === "string" && data.message.trim()) {
        return data.message;
      }
      if ("error" in data && typeof data.error === "string" && data.error.trim()) {
        return data.error;
      }
      const fieldMessages = Object.values(data).filter(
        (v): v is string => typeof v === "string" && v.trim().length > 0
      );
      if (fieldMessages.length > 0) {
        return fieldMessages.join(" · ");
      }
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

const apiClient = axios.create({
  baseURL: apiBaseURL,
  withCredentials: true,
  timeout: 10000,
});

apiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as ExtendedAxiosRequestConfig | undefined;
    const requestUrl = originalRequest?.url ?? "";
    const isAuthPath = AUTH_NO_REFRESH_PATHS.some((p) => requestUrl.includes(p));

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthPath &&
      typeof window !== "undefined"
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh(
            (token: string) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${token}`;
              }
              resolve(apiClient(originalRequest));
            },
            (refreshError: Error) => {
              reject(refreshError);
            }
          );
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshUrl = `${apiBaseURL}/auth/refresh-token`;
        const response = await axios.post<RefreshTokenResponse>(
          refreshUrl,
          {},
          {
            withCredentials: true,
            timeout: 5000,
          }
        );

        const newAccessToken = response.data.accessToken;
        if (!newAccessToken) {
          throw new Error("No access token received from refresh endpoint");
        }

        setAccessToken(newAccessToken);
        onRefreshed(newAccessToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }

        return apiClient(originalRequest);
      } catch (refreshError) {
        clearAccessToken();
        notifyAuthLogout();

        const normalizedError =
          refreshError instanceof Error
            ? refreshError
            : new Error("Session expired. Please sign in again.");
        onRefreshFailed(normalizedError);

        redirectToLogin();
        return Promise.reject(normalizedError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
