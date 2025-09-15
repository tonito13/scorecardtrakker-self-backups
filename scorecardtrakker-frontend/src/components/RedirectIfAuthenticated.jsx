import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { isTokenExpired } from "../utils/tokenUtils";

const RedirectIfAuthenticated = () => {
  const token = localStorage.getItem("token"); // or sessionStorage.getItem("token");

  // Check if token exists and is not expired
  if (token && !isTokenExpired(token)) {
    return <Navigate to="/dashboard" replace />;
  }

  // If token is expired, clear it
  if (token && isTokenExpired(token)) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }

  return <Outlet />;
};

export default RedirectIfAuthenticated;
