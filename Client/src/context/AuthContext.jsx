import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { meApi } from "../api";
import { LOGOUT_EVENT, TOKEN_KEY } from "../api/client";

const USER_KEY = "user";
const AuthContext = createContext(null);

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || null;
  } catch {
    return null;
  }
};

const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => (localStorage.getItem(TOKEN_KEY) ? readUser() : null));
  // While true we have a stored token but haven't confirmed it with the server yet.
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const logout = useCallback(() => {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setToken(null);
  }, []);

  const login = useCallback((userData, jwt) => {
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    localStorage.setItem(TOKEN_KEY, jwt);
    setUser(userData);
    setToken(jwt);
  }, []);

  /** Replace the cached user after a profile change. */
  const updateUser = useCallback((userData) => {
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    setUser(userData);
  }, []);

  // Confirm a stored session with the server once, and pick up role/profile changes.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    meApi
      .get()
      .then(updateUser)
      .catch(() => {}) // a 401 already triggered LOGOUT_EVENT; network errors keep the cached user
      .finally(() => setLoading(false));
  }, [updateUser]);

  // The API client fires this whenever the server rejects our token.
  useEffect(() => {
    window.addEventListener(LOGOUT_EVENT, logout);
    return () => window.removeEventListener(LOGOUT_EVENT, logout);
  }, [logout]);

  // Keep tabs in sync: signing in or out in one tab applies to all.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== TOKEN_KEY && e.key !== USER_KEY) return;
      const t = localStorage.getItem(TOKEN_KEY);
      if (!t) return logout();
      setToken(t);
      setUser(readUser());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [logout]);

  const value = useMemo(
    () => ({ user, token, loading, login, logout, updateUser }),
    [user, token, loading, login, logout, updateUser]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export { AuthContext };
export default AuthProvider;
