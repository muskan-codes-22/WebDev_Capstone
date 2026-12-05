import axios from "axios";

export const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || `${BACKEND_URL}/api`;

// Create one shared Axios instance so every API call uses the same base URL
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor: automatically attach the JWT token (if logged in)
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("eventease_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
