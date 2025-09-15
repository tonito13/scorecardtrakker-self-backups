import axios from "axios";
import { isTokenExpired, handleLogout } from "./tokenUtils";

const AxiosInstance = () => {
  const instance = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || (() => {
      throw new Error('VITE_API_BASE_URL is not configured! Check your environment files.');
    })(),
    //baseURL: "/api",
    headers: {
      "Content-Type": "application/json",
    },
    // withCredentials: true, // ✅ Needed for sessions/cookies across origins
  });

  instance.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    
    // Check if token is expired before making request
    if (token && isTokenExpired(token)) {
      handleLogout();
      return Promise.reject(new Error('Token expired'));
    }
    
    if (token) {
      config.headers.Authorization = "Bearer " + token;
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => {
      if (response.headers["access-token"]) {
        localStorage.setItem("token", response.headers["access-token"]);
      }
      return response;
    },
    (error) => {
      // Handle 401 Unauthorized errors (token expired or invalid)
      if (error.response?.status === 401) {
        console.log('Token expired or invalid. Logging out user...');
        handleLogout();
      }
      return Promise.reject(error);
    }
  );

  return instance;
};

export { AxiosInstance };