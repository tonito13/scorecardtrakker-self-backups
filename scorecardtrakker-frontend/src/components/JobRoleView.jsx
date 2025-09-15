import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Box,
  Typography,
  LinearProgress,
  Paper,
  Divider,
  Card,
  CardContent,
  Grid,
  Chip,
  Alert,
  AlertTitle,
  Skeleton,
  Container,
  Breadcrumbs,
  Link,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  Work as WorkIcon,
  Business as BusinessIcon,
  LocationOn as LocationIcon,
  Schedule as ScheduleIcon,
  ArrowBack as ArrowBackIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { AxiosInstance } from "../utils/AxiosInstance";

const JobRoleView = () => {
  const { job_role_unique_id } = useParams();
  const navigate = useNavigate();
  const axios = AxiosInstance();
  const [roleData, setRoleData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRole = async () => {
    if (!job_role_unique_id) {
      setError("Missing job role unique ID");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      console.log("Fetching job role with ID:", job_role_unique_id);
      const response = await axios.post(
        "/job-roles/get-job-role-detail.json",
        { job_role_unique_id },
        { headers: { "Content-Type": "application/json" } }
      );
      console.log("API response:", response.data);

      if (!response.data.success) {
        throw new Error(response.data.message || "Unable to fetch job role data");
      }
      if (!response.data.data) {
        throw new Error("Job role not found");
      }
      setRoleData(response.data.data);
    } catch (err) {
      console.error("Fetch error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load job role details"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRole();
  }, [job_role_unique_id]);

  const formatFieldValue = (value, fieldLabel) => {
    if (value === null || value === undefined || value === "") {
      return "Not specified";
    }
    if (typeof value === "boolean") {
      return value ? "Yes" : "No";
    }
    
    // Special handling for Level field - ensure it shows level name instead of unique ID
    if (fieldLabel === "Level" && typeof value === "string") {
      // If the value looks like a unique ID (contains hyphens and is long), 
      // it might not have been processed by the backend
      if (value.includes("-") && value.length > 20) {
        return "Level information not available";
      }
      // If it's already in "Name (Rank)" format, return as is
      if (value.includes("(") && value.includes(")")) {
        return value;
      }
      // Otherwise, return the value as is (should be level name from backend)
      return value;
    }
    
    return value;
  };

  const getFieldIcon = (fieldKey) => {
    const iconMap = {
      official_designation: <WorkIcon />,
      department: <BusinessIcon />,
      location: <LocationIcon />,
      employment_type: <ScheduleIcon />,
    };
    return iconMap[fieldKey] || <WorkIcon />;
  };

  const formatGroupName = (groupKey) => {
    return groupKey
      .replace(/_/g, " ")
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const LoadingSkeleton = () => (
    <Box sx={{ width: "100%", py: 4, px: 3 }}>
      <Skeleton variant="text" width="60%" height={40} sx={{ mb: 2 }} />
      <Skeleton variant="rectangular" height={200} sx={{ mb: 3, width: "100%" }} />
      <Grid container spacing={3} sx={{ width: "100%" }}>
        {[1, 2, 3].map((item) => (
          <Grid item xs={12} md={6} key={item} sx={{ width: "100%" }}>
            <Card sx={{ width: "100%" }}>
              <CardContent sx={{ width: "100%" }}>
                <Skeleton variant="text" width="40%" height={30} sx={{ mb: 1 }} />
                <Skeleton variant="text" width="80%" height={20} />
                <Skeleton variant="text" width="60%" height={20} />
                <Skeleton variant="text" width="70%" height={20} />
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );

  if (loading) {
    return (
      <Box>
        <LinearProgress sx={{ position: "fixed", top: 0, left: 0, width: "100%", zIndex: 9999 }} />
        <LoadingSkeleton />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ width: "100%", py: 4, px: 3 }}>
        <Alert 
          severity="error" 
          sx={{ mb: 3, width: "100%" }}
          action={
            <Tooltip title="Retry">
              <IconButton
                color="inherit"
                size="small"
                onClick={fetchRole}
              >
                <RefreshIcon />
              </IconButton>
            </Tooltip>
          }
        >
          <AlertTitle>Error Loading Job Role</AlertTitle>
          {error}
        </Alert>
        <Box sx={{ textAlign: "center", mt: 4, width: "100%" }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Unable to load job role details
          </Typography>
          <Chip
            label="Go Back"
            onClick={() => {
              // Try to go back, if no history, go to job roles list
              if (window.history.length > 1) {
                navigate(-1);
              } else {
                navigate('/job-roles');
              }
            }}
            clickable
            sx={{ mt: 2 }}
          />
        </Box>
      </Box>
    );
  }

  const positionTitle =
    roleData.groups?.position_basic?.official_designation?.value ||
    "Unknown Position";

  return (
    <Box sx={{ width: "100%", py: 4, px: 3 }}>
      {/* Header with breadcrumbs and actions */}
      <Box sx={{ mb: 4, width: "100%" }}>
        <Breadcrumbs sx={{ mb: 2 }}>
          <Link
            color="inherit"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              // Try to go back, if no history, go to job roles list
              if (window.history.length > 1) {
                navigate(-1);
              } else {
                navigate('/job-roles');
              }
            }}
            sx={{ display: "flex", alignItems: "center", cursor: "pointer" }}
          >
            <ArrowBackIcon sx={{ mr: 0.5, fontSize: 20 }} />
            Back
          </Link>
          <Typography color="text.primary">Job Roles</Typography>
          <Typography color="text.primary">{positionTitle}</Typography>
        </Breadcrumbs>

        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3, width: "100%" }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
            {positionTitle}
          </Typography>
          <Tooltip title="Refresh">
            <IconButton onClick={fetchRole} color="primary">
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Main content */}
      <Grid container spacing={3} sx={{ width: "100%" }}>
        {/* Key Information Card */}
        <Grid item xs={12} md={4} sx={{ width: "100%" }}>
          <Card elevation={2} sx={{ height: "fit-content", width: "100%" }}>
            <CardContent sx={{ width: "100%" }}>
              <Typography variant="h6" gutterBottom sx={{ 
                display: "flex", 
                alignItems: "center", 
                mb: 2,
                color: "primary.main",
                fontWeight: 600
              }}>
                <WorkIcon sx={{ mr: 1, color: "primary.main" }} />
                {formatGroupName("position_basic")}
              </Typography>
              <Divider sx={{ mb: 2 }} />
              
              {roleData.groups?.position_basic && (
                <Box sx={{ mb: 2, width: "100%" }}>
                  {Object.entries(roleData.groups.position_basic).map(([fieldKey, fieldData]) => (
                    <Box key={fieldKey} sx={{ mb: 1.5, width: "100%" }}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {fieldData.label}
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {formatFieldValue(fieldData.value, fieldData.label)}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Detailed Information */}
        <Grid item xs={12} md={8} sx={{ width: "100%" }}>
          <Grid container spacing={3} sx={{ width: "100%" }}>
            {Object.entries(roleData.groups).map(([groupKey, fields]) => {
              // Skip position_basic as it's shown in the sidebar
              if (groupKey === "position_basic") return null;
              
              return (
                <Grid item xs={12} key={groupKey} sx={{ width: "100%" }}>
                  <Card elevation={2} sx={{ width: "100%" }}>
                    <CardContent sx={{ width: "100%" }}>
                      <Typography 
                        variant="h6" 
                        sx={{ 
                          mb: 2, 
                          display: "flex", 
                          alignItems: "center",
                          color: "primary.main",
                          fontWeight: 600
                        }}
                      >
                        {getFieldIcon(groupKey)}
                        <Box sx={{ ml: 1 }}>
                          {formatGroupName(groupKey)}
                        </Box>
                      </Typography>
                      
                      <Grid container spacing={2} sx={{ width: "100%" }}>
                        {Object.entries(fields).map(([fieldKey, fieldData]) => (
                          <Grid item xs={12} sm={6} key={fieldKey} sx={{ width: "100%" }}>
                            <Box sx={{ 
                              p: 2, 
                              border: "1px solid", 
                              borderColor: "divider", 
                              borderRadius: 1,
                              backgroundColor: "background.paper",
                              width: "100%"
                            }}>
                              <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                                {fieldData.label}
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                {formatFieldValue(fieldData.value, fieldData.label)}
                              </Typography>
                            </Box>
                          </Grid>
                        ))}
                      </Grid>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </Grid>
      </Grid>
    </Box>
  );
};

export default JobRoleView;