import { createContext, useContext, useState, useEffect } from "react";
import { isTokenExpired } from "../utils/tokenUtils";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");
    
    // Check if token exists and is not expired
    if (token && user && !isTokenExpired(token)) {
      setAuth({ token, user: JSON.parse(user) });
    } else if (token && isTokenExpired(token)) {
      // Token is expired, clear it
      console.log('Token expired on app load. Clearing authentication...');
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setAuth(null);
    }
  }, []);

  const login = (token, user) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user)); // Store user object as a string
    setAuth({ token, user });
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setAuth(null);
  };

  return (
    <AuthContext.Provider value={{ auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export default function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}