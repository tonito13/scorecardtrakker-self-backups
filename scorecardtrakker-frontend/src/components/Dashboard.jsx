import React, { useState, useEffect } from "react";
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  Avatar,
  Divider,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  People as PeopleIcon,
  Work as WorkIcon,
  Assignment as AssignmentIcon,
  Add as AddIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { AxiosInstance } from "../utils/AxiosInstance";
import useAuth from "../hooks/UseAuth";

const Dashboard = () => {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState({
    totalEmployees: 0,
    totalJobRoles: 0,
    pendingMovements: 0,
    recentActivities: [],
  });

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const axiosInstance = AxiosInstance();
      const response = await axiosInstance.get('/dashboard/get-dashboard-data.json');
      
      if (response.data.success) {
        setDashboardData(response.data.data);
      } else {
        setError("Failed to load dashboard data. Please try again.");
      }
    } catch (err) {
      console.error("Dashboard data fetch error:", err);
      
      // Fallback to mock data if API is not available
      const fallbackData = {
        totalEmployees: 0,
        totalJobRoles: 0,
      pendingMovements: 0,
      recentActivities: [
        {
            id: 1,
            type: "employee",
            action: "Dashboard loaded",
            description: "Dashboard is now available",
            timestamp: new Date().toISOString(),
          },
        ],
      };
      
      setDashboardData(fallbackData);
      setError("Using fallback data. API endpoint may not be ready yet.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const getActivityIcon = (type) => {
    switch (type) {
      case "employee":
        return <PeopleIcon color="primary" />;
      case "movement":
        return <TrendingUpIcon color="secondary" />;
      case "routine":
        return <ScheduleIcon color="success" />;
      case "project":
        return <EngineeringIcon color="warning" />;
      case "system":
        return <AccountTreeIcon color="info" />;
      case "info":
        return <InfoIcon color="info" />;
      default:
        return <AssignmentIcon />;
    }
  };

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const timestampDate = new Date(timestamp);
    const diff = now - timestampDate;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days} day${days > 1 ? "s" : ""} ago`;
    } else if (hours > 0) {
      return `${hours} hour${hours > 1 ? "s" : ""} ago`;
    } else {
      return "Just now";
    }
  };

  const quickActions = [
    {
      title: "Add Employee",
      icon: <AddIcon />,
      color: "primary",
      path: "/employees/add-employee",
      adminOnly: true, // Only show for admin users
    },
  ];

  // Get user role with fallback
  const userRole = auth?.user?.user_role || auth?.user?.role || auth?.user?.user_type || "User";
  
  // Filter quick actions based on user role
  const filteredQuickActions = quickActions.filter(action => {
    if (action.adminOnly) {
      return userRole.toLowerCase() === "admin";
    }
    return true; // Show all other actions to all users
  });

  const metricCards = [
    {
      title: "Total Employees",
      value: dashboardData.totalEmployees,
      icon: <PeopleIcon />,
      color: "#1976d2",
      path: "/employee-management/employees",
    },
    {
      title: "Job Roles",
      value: dashboardData.totalJobRoles,
      icon: <WorkIcon />,
      color: "#388e3c",
      path: "/job-roles",
    },
  ];

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="60vh"
      >
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ mb: 4, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom>
            Dashboard
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Welcome back, {auth?.user?.first_name || "User"}! Here's an overview of your organization.
          </Typography>
        </Box>
        <Tooltip title="Refresh Dashboard">
          <IconButton onClick={fetchDashboardData} color="primary">
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Quick Actions */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Quick Actions
          </Typography>
          <Grid container spacing={2}>
            {filteredQuickActions.map((action, index) => (
              <Grid item xs={12} sm={6} md={3} key={index}>
                <Button
                  variant="outlined"
                  startIcon={action.icon}
                  fullWidth
                  onClick={() => navigate(action.path)}
                  sx={{
                    justifyContent: "flex-start",
                    textTransform: "none",
                    height: 48,
                  }}
                >
                  {action.title}
                </Button>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* Metrics Grid */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {metricCards.map((metric, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card
              sx={{
                cursor: "pointer",
                transition: "transform 0.2s, box-shadow 0.2s",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow: 4,
                },
              }}
              onClick={() => navigate(metric.path)}
            >
              <CardContent>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <Avatar
                    sx={{
                      bgcolor: metric.color,
                      mr: 2,
                      width: 48,
                      height: 48,
                    }}
                  >
                    {metric.icon}
                  </Avatar>
                  <Box>
                    <Typography variant="h4" component="div" fontWeight="bold">
                      {metric.value}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {metric.title}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

    </Box>
  );
};

export default Dashboard; 