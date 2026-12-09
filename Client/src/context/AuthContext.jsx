import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { authApi, meApi } from "../api";
import { LOGOUT_EVENT } from "../api/client";

// The session itself is an httpOnly cookie that page scripts can't read (or steal). We only keep a
// copy of the signed-in user's profile (name, email, role; never a token), so the navbar renders
// instantly on reload; the server re-confirms it on every page load.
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
  const [user, setUser] = useState(readUser);
  // True until the server has confirmed (or rejected) the session cookie.
  const [loading, setLoading] = useState(true);

  const forget = useCallback(() => {
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  /** Call with the user returned by login / verify-email / become-host (the cookie is already set). */
  const login = useCallback((userData) => {
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    setUser(userData);
  }, []);

  const logout = useCallback(async () => {
    forget();
    await authApi.logout().catch(() => {}); // clears the cookie; we're signed out locally either way
  }, [forget]);

  /** Replace the cached user after a profile change. */
  const updateUser = login;

  // Ask the server who we are: the cookie is invisible to us, so this is the only way to know.
  useEffect(() => {
    meApi
      .get()
      .then(login)
      .catch((err) => {
        if (err.status === 401) forget(); // network errors keep the cached user
      })
      .finally(() => setLoading(false));
  }, [login, forget]);

  // The API client fires this whenever the server rejects our session.
  useEffect(() => {
    window.addEventListener(LOGOUT_EVENT, forget);
    return () => window.removeEventListener(LOGOUT_EVENT, forget);
  }, [forget]);

  // Keep tabs in sync: signing in or out in one tab applies to all.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === USER_KEY) setUser(readUser());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout, updateUser }), [user, loading, login, logout, updateUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export { AuthContext };
export default AuthProvider;
