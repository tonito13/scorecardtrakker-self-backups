import { useLocation, Navigate, Outlet } from "react-router-dom";
import useAuth from "../hooks/UseAuth"; // Ensure correct casing
import { useState, useEffect } from "react";
import { isTokenExpired } from "../utils/tokenUtils";

const RequireAuth = ({ redirectPath }) => {
  const { auth, logout } = useAuth();
  const location = useLocation();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    setTimeout(() => {
      setIsChecking(false);
    }, 500);
  }, []);

  // Check for token expiration
  useEffect(() => {
    if (auth?.token && isTokenExpired(auth.token)) {
      console.log('Token expired in RequireAuth. Logging out...');
      logout();
    }
  }, [auth?.token, logout]);

  if (isChecking) {
    return null;
  }

  // Check if token is valid and not expired
  if (auth?.token && !isTokenExpired(auth.token)) {
    if (location.pathname === "/signin") {
      return <Navigate to={redirectPath} replace />;
    }
    return <Outlet />;
  }

  return <Navigate to="/signin" state={{ from: location }} replace />;
};

export default RequireAuth;