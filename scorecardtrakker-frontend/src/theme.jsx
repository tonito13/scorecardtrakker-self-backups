import { createTheme } from "@mui/material";

const theme = createTheme({
  palette: {
    primary: { main: "#9c27b0" },
    secondary: { main: "#8FD357" },
    info: { main: "#27B09C" },
    success: { main: "#27B09C" },
    warning: { main: "#e1d51e" },
    background: { default: "#f9f9f9" },
  },
  typography: { fontFamily: "'Roboto', 'Arial', sans-serif" },
});

export default theme;
