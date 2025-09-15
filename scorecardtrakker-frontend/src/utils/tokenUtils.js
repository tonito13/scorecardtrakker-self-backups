// Function to check if token is expired
export const isTokenExpired = (token) => {
  if (!token) return true;
  
  try {
    // Decode JWT token (without verification)
    const payload = JSON.parse(atob(token.split('.')[1]));
    const currentTime = Date.now() / 1000;
    
    // Check if token has expired
    return payload.exp < currentTime;
  } catch (error) {
    console.error('Error checking token expiration:', error);
    return true; // Assume expired if we can't decode
  }
};

// Function to handle logout
export const handleLogout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  
  // Redirect to signin page
  if (window.location.pathname !== '/signin') {
    window.location.href = '/signin';
  }
};

// Function to get token payload (for debugging or other uses)
export const getTokenPayload = (token) => {
  if (!token) return null;
  
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch (error) {
    console.error('Error decoding token payload:', error);
    return null;
  }
}; 