import React, { useState } from "react";
import {
  Box,
  TextField,
  Button,
  Typography,
  Checkbox,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Paper,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { useNavigate } from "react-router-dom";
import ProgressModal from "./ProgressModal";
import useAuth from "../hooks/UseAuth"; // Ensure correct casing
import { AxiosInstance } from "../utils/AxiosInstance";
import logo from "../logo.png";


const SignIn = () => {
  const axios = AxiosInstance();
  const { login } = useAuth();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isChecked, setIsChecked] = useState(false);

  const handleClickShowPassword = () => setShowPassword((prev) => !prev);

  const objectToFormData = (object) => {
    const formData = new FormData();
    Object.keys(object).forEach((key) => formData.append(key, object[key]));
    return formData;
  };

  const handleSignIn = async () => {
    setError("");
  
    if (!username || !password) {
      setError("Please enter your username and password.");
      return;
    }
  
    if (!isChecked) {
      setError("You must agree to the Terms and Conditions.");
      return;
    }
  
    setLoading(true);
  
    try {
      const formData = objectToFormData({ username, password });
      const loginOptions = {
        method: "POST",
        url: "/users/login.json",
        data: formData,
      };
  
      const response = await axios(loginOptions);
  
      if (response.data.token && response.data.user) {
        login(response.data.token, response.data.user); // Pass token and user
        navigate("/dashboard");
      } else {
        setError("Invalid credentials. Please try again.");
      }
    } catch (error) {
      console.error("Login failed:", error);
      setError("Login failed. Please check your credentials and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      display="flex"
      justifyContent="center"
      alignItems="center"
      height="100vh"
      width="100vw"
      bgcolor="#f9f9f9"
    >
      <Paper
        elevation={1}
        sx={{ padding: 4, borderRadius: 3, width: 400, textAlign: "center" }}
      >
        <Box display="flex" justifyContent="center" mb={2}>
                      <img src={logo} alt="Scorecard Trakker Logo" style={{ width: 60 }} />
        </Box>
        <Typography variant="h5" fontWeight="bold" gutterBottom>
          Sign in to ScorecardTrakker
        </Typography>
        {error && <Typography color="error">{error}</Typography>}

        <TextField
          fullWidth
          margin="normal"
          label="Username"
          variant="outlined"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <TextField
          fullWidth
          margin="normal"
          label="Password"
          type={showPassword ? "text" : "password"}
          variant="outlined"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  onClick={handleClickShowPassword}
                  edge="end"
                  sx={{
                    "&:focus": { outline: "none" }, // Removes outline on focus
                  }}
                >
                  {showPassword ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />

        <Box
          display="flex"
          flexDirection="column"
          alignItems="flex-start"
          width="100%"
          mt={1}
          marginBottom={3}
        >
          <FormControlLabel
            control={
              <Checkbox
                checked={isChecked}
                onChange={(e) => setIsChecked(e.target.checked)}
                sx={{ padding: "0 9px 0 0" }} // Reduce padding for better alignment
              />
            }
            label={
              <Typography variant="body2">
                I agree to the{" "}
                <a href="#" style={{ color: "#673ab7", fontWeight: "bold" }}>
                  Terms and Conditions
                </a>
              </Typography>
            }
            sx={{ width: "100%", marginLeft: 0 }}
          />
        </Box>

        <Button
          fullWidth
          variant="contained"
          color="primary"
          sx={{
            mt: 1,
            "&:focus": { outline: "none" }, // Removes outline on focus
            "&:hover": { outline: "none" }, // Ensures no outline on hover
          }}
          onClick={handleSignIn}
          disabled={loading}
        >
          SIGN IN
        </Button>
        <Typography variant="body2" sx={{ mt: 2 }}>
          <a href="#" style={{ textDecoration: "none", color: "#a060c4" }}>
            Forgot your password?
          </a>
        </Typography>
      </Paper>

      <ProgressModal
        open={loading}
        message="Checking credentials... Please wait..."
      />
    </Box>
  );
};

export default SignIn;
