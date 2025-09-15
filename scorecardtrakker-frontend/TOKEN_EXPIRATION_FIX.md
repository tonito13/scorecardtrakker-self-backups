# Token Expiration Fix

## Problem
The application was not automatically logging out users when their JWT tokens expired, which could lead to security issues and poor user experience.

## Solution
Implemented a comprehensive token expiration handling system with the following components:

### 1. Centralized Token Utilities (`src/utils/tokenUtils.js`)
- `isTokenExpired(token)`: Checks if a JWT token has expired by decoding the payload
- `handleLogout()`: Centralized logout function that clears localStorage and redirects to signin
- `getTokenPayload(token)`: Utility function to decode token payload for debugging

### 2. Enhanced Axios Instance (`src/utils/AxiosInstance.jsx`)
- **Request Interceptor**: Checks token expiration before making API requests
- **Response Interceptor**: Handles 401 Unauthorized errors globally
- Automatically logs out users when tokens expire or become invalid

### 3. Updated Authentication Hook (`src/hooks/UseAuth.jsx`)
- Checks token expiration on app initialization
- Automatically clears expired tokens from localStorage
- Prevents users from being authenticated with expired tokens

### 4. Enhanced Route Protection
- **RequireAuth**: Checks token expiration during route protection
- **RedirectIfAuthenticated**: Prevents redirects with expired tokens
- Both components now validate token expiration before allowing access

### 5. Removed Redundant Error Handling
- Removed individual 401 error handlers from components
- Centralized all token expiration logic in Axios interceptors
- Cleaned up unused imports and dependencies

## How It Works

1. **On App Load**: The `UseAuth` hook checks if the stored token is expired and clears it if necessary
2. **Before API Requests**: The Axios request interceptor validates token expiration
3. **On API Responses**: The Axios response interceptor catches 401 errors and logs out the user
4. **During Navigation**: Route protection components validate token expiration
5. **Automatic Redirect**: Users are automatically redirected to the signin page when tokens expire

## Benefits

- **Security**: Users are automatically logged out when tokens expire
- **User Experience**: No more confusing API errors due to expired tokens
- **Maintainability**: Centralized token handling reduces code duplication
- **Consistency**: All components now handle token expiration uniformly

## Testing

To test the token expiration functionality:

1. Log in to the application
2. Wait for the token to expire (or manually modify the token in localStorage)
3. Try to navigate to a protected route or make an API call
4. Verify that the user is automatically logged out and redirected to the signin page

## Files Modified

- `src/utils/tokenUtils.js` (new)
- `src/utils/AxiosInstance.jsx`
- `src/hooks/UseAuth.jsx`
- `src/components/RequireAuth.jsx`
- `src/components/RedirectIfAuthenticated.jsx`
- `src/components/Employees.jsx`
- `src/components/OrgChart.jsx`
- `src/components/Policies.jsx`
- `src/components/SpecialProjects.jsx`
- `src/components/RolesLevels.jsx` 