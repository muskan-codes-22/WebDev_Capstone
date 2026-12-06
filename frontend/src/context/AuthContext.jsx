import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

const TOKEN_KEY = "eventease_token";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);
  const [isNewSignup, setIsNewSignup] = useState(false);

  // Whenever the app loads with a saved token, verify it with /api/auth/me
  useEffect(() => {
    const loadCurrentUser = async () => {
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/auth/me");
        setUser(response.data.user);
      } catch (error) {
        // Clear invalid or expired tokens
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadCurrentUser();
  }, [token]);

  const saveSession = (newToken, userData) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(userData);
  };

  const register = async (formData) => {
    const response = await api.post("/auth/register", formData);
    setIsNewSignup(true);
    saveSession(response.data.token, response.data.user);
    return response.data.user;
  };

  const login = async (formData) => {
    const response = await api.post("/auth/login", formData);
    setIsNewSignup(false);
    saveSession(response.data.token, response.data.user);
    return response.data.user;
  };

  // Used after GitHub OAuth redirects back with ?token=...
  const completeOAuthLogin = async (oauthToken) => {
    setIsNewSignup(false);
    localStorage.setItem(TOKEN_KEY, oauthToken);
    setToken(oauthToken);
    const response = await api.get("/auth/me");
    setUser(response.data.user);
    return response.data.user;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setIsNewSignup(false);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isNewSignup,
        isAuthenticated: Boolean(user),
        register,
        login,
        completeOAuthLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
