"use client";

import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { api, refreshTokens, tokenStore } from "@/lib/api";

export type Role = "ADMIN" | "MANAGER" | "EMPLOYEE";
export type User = { email: string; role: Role };

type AuthState = {
  user: User | null;
  loading: boolean;
  login: (accessToken: string, refreshToken: string) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

// Reads the email and role out of the JWT. This is for DISPLAY only;
// the server checks the signature on every request.
function decodeToken(token: string): User | null {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    if (payload.exp * 1000 < Date.now()) return null; // expired
    return { email: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On first load, restore the login from the saved tokens
  useEffect(() => {
    async function restore() {
      let token = tokenStore.get();
      let decoded = token ? decodeToken(token) : null;

      // The access token has expired (for example the tab stayed closed for a while):
      // try the refresh token before giving up
      if (!decoded && tokenStore.getRefresh()) {
        if (await refreshTokens()) {
          token = tokenStore.get();
          decoded = token ? decodeToken(token) : null;
        }
      }

      if (!decoded) tokenStore.clear();
      setUser(decoded);
      setLoading(false);
    }
    restore();
  }, []);

  const login = useCallback((accessToken: string, refreshToken: string) => {
    tokenStore.set(accessToken, refreshToken);
    setUser(decodeToken(accessToken));
  }, []);

  const logout = useCallback(() => {
    // Revoke the refresh token on the server. The request is built right away,
    // before the tokens are cleared on the next lines. Errors are ignored.
    const refreshToken = tokenStore.getRefresh();
    if (refreshToken) {
      api("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      }).catch(() => {});
    }
    tokenStore.clear();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}