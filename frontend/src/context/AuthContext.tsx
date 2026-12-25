"use client";

import { AuthContextType } from "@/types";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";

interface JwtPayload {
  sub?: string;
  roles?: string[];
  role?: string;
  exp?: number;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function resolveRole(payload: JwtPayload | null): string | null {
  if (!payload) return null;
  if (Array.isArray(payload.roles) && payload.roles.length > 0) {
    return payload.roles[0];
  }
  return payload.role ?? null;
}

function decodeToken(jwt: string): JwtPayload | null {
  try {
    const base64Url = jwt.split(".")[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded)) as JwtPayload;
    if (typeof payload.exp === "number" && payload.exp * 1000 <= Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthInitialized, setIsAuthInitialized] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);

  const applyToken = useCallback((jwt: string | null) => {
    if (!jwt) {
      setToken(null);
      setRole(null);
      setUsername(null);
      return;
    }
    const payload = decodeToken(jwt);
    if (!payload) {
      localStorage.removeItem("accessToken");
      setToken(null);
      setRole(null);
      setUsername(null);
      return;
    }
    setToken(jwt);
    setRole(resolveRole(payload));
    setUsername(payload.sub ?? null);
  }, []);

  useEffect(() => {
    const storedToken = localStorage.getItem("accessToken");
    applyToken(storedToken);
    setIsAuthInitialized(true);
  }, [applyToken]);

  useEffect(() => {
    const handleForcedLogout = () => {
      applyToken(null);
      setIsAuthInitialized(true);
    };
    const handleTokenRefreshed = (event: Event) => {
      const customEvent = event as CustomEvent<string>;
      applyToken(customEvent.detail ?? localStorage.getItem("accessToken"));
    };

    window.addEventListener("auth:logout", handleForcedLogout);
    window.addEventListener("auth:token-refreshed", handleTokenRefreshed);
    return () => {
      window.removeEventListener("auth:logout", handleForcedLogout);
      window.removeEventListener("auth:token-refreshed", handleTokenRefreshed);
    };
  }, [applyToken]);

  const login = useCallback(
    (newToken: string) => {
      localStorage.setItem("accessToken", newToken);
      applyToken(newToken);
      setIsAuthInitialized(true);
    },
    [applyToken]
  );

  const logout = useCallback(() => {
    localStorage.removeItem("accessToken");
    applyToken(null);
    setIsAuthInitialized(true);
  }, [applyToken]);

  const value = useMemo<AuthContextType>(() => {
    const isAdmin = role === "ROLE_ADMIN" || role === "ADMIN";
    const isOrganizer =
      isAdmin || role === "ROLE_ORGANIZER" || role === "ORGANIZER";
    return {
      isAuthInitialized,
      isLoggedIn: Boolean(token),
      username,
      role,
      isOrganizer,
      isAdmin,
      token,
      login,
      logout,
    };
  }, [isAuthInitialized, token, username, role, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
