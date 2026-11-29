import { createContext, createElement, useCallback, useContext, useEffect, useState } from "react";
import { api, loadToken, setToken, setUnauthorizedHandler } from "./api";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    loadToken()
      .then((t) => (t ? api("/api/auth/me").then(setUser) : null))
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, []);

  const signIn = useCallback(async (res) => {
    await setToken(res.token);
    setUser(res.user);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {}
    await setToken(null);
    setUser(null);
  }, []);

  return createElement(AuthCtx.Provider, { value: { user, ready, signIn, signOut } }, children);
}

export const useAuth = () => useContext(AuthCtx);
