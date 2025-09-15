import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  Avatar,
  Button,
  LinearProgress,
  Divider,
  IconButton,
  Tooltip,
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
  Stack,
  Badge,
} from "@mui/material";
import { 
  ArrowBack, 
  Edit, 
  Delete, 
  Refresh as RefreshIcon,
  Person as PersonIcon,
  Work as WorkIcon,
  Business as BusinessIcon,
  Badge as BadgeIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  LocationOn as LocationIcon,
  CalendarToday as CalendarIcon,
  AccessTime as TimeIcon,
  Star as StarIcon,
} from "@mui/icons-material";
import { useParams, useNavigate } from "react-router-dom";
import { AxiosInstance } from "../utils/AxiosInstance";
import DeleteConfirmationDialog from "./DeleteConfirmationDialog";
import ProgressModal from "./ProgressModal";
import SuccessErrorModal from "./SuccessErrorModal";

const BASE_FILE_URL = import.meta.env.VITE_FILE_BASE_URL;

const ViewEmployee = () => {
  const axios = AxiosInstance();
  const { employee_unique_id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [successErrorModal, setSuccessErrorModal] = useState({
    open: false,
    type: "",
    message: "",
  });

  const fetchEmployee = async () => {
    if (!employee_unique_id) {
      setError("Missing employee unique ID");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await axios.post(
        "/employees/getEmployeeData.json",
        { employee_unique_id },
        { headers: { "Content-Type": "application/json" } }
      );

      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.message || "Unable to fetch employee data");
      }

      setEmployee(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load employee details"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployee();
  }, [employee_unique_id]);

  const formatFieldValue = (value, fieldLabel) => {
    if (value === null || value === undefined || value === "") {
      return "Not specified";
    }
    if (typeof value === "boolean") {
      return value ? "Yes" : "No";
    }
    
    // Special handling for "Reports To" field
    if (fieldLabel.toLowerCase().includes("reports to") && employee?.reports_to) {
      if (employee.reports_to.first_name && employee.reports_to.last_name) {
        return `${employee.reports_to.first_name} ${employee.reports_to.last_name}`;
      } else if (employee.reports_to.first_name || employee.reports_to.last_name) {
        return `${employee.reports_to.first_name || ""} ${employee.reports_to.last_name || ""}`.trim();
      }
    }
    
    return value;
  };

  const getFieldIcon = (fieldLabel) => {
    const label = fieldLabel.toLowerCase();
    if (label.includes("name")) return <PersonIcon />;
    if (label.includes("role") || label.includes("position")) return <WorkIcon />;
    if (label.includes("department") || label.includes("company")) return <BusinessIcon />;
    if (label.includes("id") || label.includes("employee")) return <BadgeIcon />;
    if (label.includes("email")) return <EmailIcon />;
    if (label.includes("phone") || label.includes("mobile") || label.includes("contact")) return <PhoneIcon />;
    if (label.includes("address") || label.includes("location")) return <LocationIcon />;
    if (label.includes("date") || label.includes("birth") || label.includes("hire")) return <CalendarIcon />;
    if (label.includes("time") || label.includes("schedule")) return <TimeIcon />;
    return <PersonIcon />;
  };

  const categorizeFields = (fields) => {
    const categories = {
      contact: [],
      personal: [],
      work: [],
      other: []
    };

    fields.forEach(field => {
      const label = (field.customize_field_label || field.label || "").toLowerCase();
      
      if (label.includes("email") || label.includes("phone") || label.includes("mobile") || 
          label.includes("contact") || label.includes("address")) {
        categories.contact.push(field);
      } else if (label.includes("name") || label.includes("birth") || label.includes("gender") ||
                 label.includes("nationality") || label.includes("marital")) {
        categories.personal.push(field);
      } else if (label.includes("role") || label.includes("position") || label.includes("department") ||
                 label.includes("manager") || label.includes("hire") || label.includes("salary")) {
        categories.work.push(field);
      } else {
        categories.other.push(field);
      }
    });

    return categories;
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

  const handleDelete = () => setDeleteDialogOpen(true);

  const handleDeleteConfirm = async () => {
    setDeleteDialogOpen(false);
    setProgressModalOpen(true);
    try {
      const response = await axios.post("/employees/deleteEmployee.json", {
        employee_unique_id,
      });
      if (!response.data.success) {
        throw new Error(response.data.message || "Failed to delete employee");
      }
      setSuccessErrorModal({
        open: true,
        type: "success",
        message: `Employee deleted successfully!`,
      });
      setTimeout(() => navigate("/employees"), 2000);
    } catch (error) {
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: error.message || "Failed to delete employee. Please try again.",
      });
    } finally {
      setProgressModalOpen(false);
    }
  };

  const handleDeleteCancel = () => setDeleteDialogOpen(false);
  const handleSuccessErrorClose = () => setSuccessErrorModal({ open: false, type: "", message: "" });
  const handleEdit = () => navigate(`/employees/edit/${employee_unique_id}`);
  const handleBack = () => navigate("/employee-management/employees");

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
                onClick={fetchEmployee}
              >
                <RefreshIcon />
              </IconButton>
            </Tooltip>
          }
        >
          <AlertTitle>Error Loading Employee</AlertTitle>
          {error}
        </Alert>
        <Box sx={{ textAlign: "center", mt: 4, width: "100%" }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Unable to load employee details
          </Typography>
          <Chip
            label="Go Back"
            onClick={handleBack}
            clickable
            sx={{ mt: 2 }}
          />
        </Box>
      </Box>
    );
  }

  if (!employee) {
    return (
      <Box sx={{ width: "100%", py: 4, px: 3 }}>
        <Alert severity="warning" sx={{ mb: 3, width: "100%" }}>
          <AlertTitle>Employee Not Found</AlertTitle>
          The requested employee could not be found.
        </Alert>
        <Box sx={{ textAlign: "center", mt: 4, width: "100%" }}>
          <Chip
            label="Go Back"
            onClick={handleBack}
            clickable
            sx={{ mt: 2 }}
          />
        </Box>
      </Box>
    );
  }

  let firstName = "N/A";
  let lastName = "N/A";
  let jobRole = employee.job_role ?? "N/A";
  let employeeId = "N/A";
  let email = "N/A";
  let phone = "N/A";

  for (const group of employee.structure || []) {
    for (const field of group.fields || []) {
      const label = field.customize_field_label || field.label || "Unknown Field";
      const value = employee.answers?.[group.id]?.[field.id] ?? "N/A";
      if (label === "First Name") firstName = value;
      if (label === "Last Name") lastName = value;
      if (label === "Employee ID") employeeId = value;
      if (label.toLowerCase().includes("email")) email = value;
      if (label.toLowerCase().includes("phone") || label.toLowerCase().includes("mobile")) phone = value;
    }
  }

  const employeeName = `${firstName} ${lastName}`.trim() || "Unknown Employee";
  const imageUrl = employee.profile_image ? `${BASE_FILE_URL}${employee.profile_image}` : "/default-avatar.png";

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
              handleBack();
            }}
            sx={{ display: "flex", alignItems: "center", cursor: "pointer" }}
          >
            <ArrowBack sx={{ mr: 0.5, fontSize: 20 }} />
            Back
          </Link>
          <Typography color="text.primary">Employees</Typography>
          <Typography color="text.primary">{employeeName}</Typography>
        </Breadcrumbs>

        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3, width: "100%" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
              {employeeName}
            </Typography>
            <Chip 
              label="Active" 
              color="success" 
              size="small"
              icon={<StarIcon />}
            />
          </Box>
          
          {/* Action Buttons with better styling */}
          <Box sx={{ 
            display: "flex", 
            alignItems: "center", 
            gap: 0.5,
            bgcolor: 'background.paper',
            borderRadius: 2,
            p: 0.5,
            boxShadow: 1
          }}>
            <Tooltip title="Refresh data">
              <IconButton 
                onClick={fetchEmployee} 
                color="primary"
                size="small"
                sx={{ 
                  p: 1,
                  '&:hover': {
                    bgcolor: 'primary.light',
                    color: 'primary.contrastText'
                  }
                }}
              >
                <RefreshIcon sx={{ fontSize: 20 }} />
              </IconButton>
            </Tooltip>
            
            <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
            
            <Tooltip title="Edit employee">
              <IconButton 
                onClick={handleEdit} 
                color="primary"
                size="small"
                sx={{ 
                  p: 1,
                  '&:hover': {
                    bgcolor: 'primary.light',
                    color: 'primary.contrastText'
                  }
                }}
              >
                <Edit sx={{ fontSize: 20 }} />
              </IconButton>
            </Tooltip>
            
            <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
            
            <Tooltip title="Delete employee">
              <IconButton 
                onClick={handleDelete} 
                color="error"
                size="small"
                sx={{ 
                  p: 1,
                  '&:hover': {
                    bgcolor: 'error.light',
                    color: 'error.contrastText'
                  }
                }}
              >
                <Delete sx={{ fontSize: 20 }} />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </Box>

      {/* Main content */}
      <Grid container spacing={3} sx={{ width: "100%" }}>
        {/* Profile Information Card */}
        <Grid item xs={12} md={4} sx={{ width: "100%" }}>
          <Card elevation={2} sx={{ height: "fit-content", width: "100%" }}>
            <CardContent sx={{ width: "100%" }}>
              <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 3 }}>
                <Badge
                  overlap="circular"
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                  badgeContent={
                    <Box sx={{ 
                      width: 16, 
                      height: 16, 
                      borderRadius: '50%', 
                      bgcolor: 'success.main',
                      border: '2px solid white'
                    }} />
                  }
                >
                  <Avatar 
                    src={imageUrl} 
                    alt={employeeName} 
                    sx={{ 
                      width: 120, 
                      height: 120, 
                      mb: 2,
                      border: "3px solid",
                      borderColor: "primary.main"
                    }} 
                  />
                </Badge>
                <Typography variant="h6" sx={{ fontWeight: 600, textAlign: "center" }}>
                  {employeeName}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
                  {formatFieldValue(jobRole, "Job Role")}
                </Typography>
              </Box>
              
              <Divider sx={{ mb: 3 }} />
              
              {/* Quick Info */}
              <Stack spacing={2} sx={{ width: "100%" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <BadgeIcon color="primary" sx={{ fontSize: 20 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Employee ID
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {formatFieldValue(employeeId, "Employee ID")}
                    </Typography>
                  </Box>
                </Box>
                
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <WorkIcon color="primary" sx={{ fontSize: 20 }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Reports To
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {employee.reports_to && employee.reports_to.first_name && employee.reports_to.last_name
                        ? `${employee.reports_to.first_name} ${employee.reports_to.last_name}`
                        : employee.reports_to && (employee.reports_to.first_name || employee.reports_to.last_name)
                        ? `${employee.reports_to.first_name || ""} ${employee.reports_to.last_name || ""}`.trim()
                        : "Not specified"}
                    </Typography>
                  </Box>
                </Box>

                {email !== "N/A" && (
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <EmailIcon color="primary" sx={{ fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Email
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {email}
                      </Typography>
                    </Box>
                  </Box>
                )}

                {phone !== "N/A" && (
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <PhoneIcon color="primary" sx={{ fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Phone
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {phone}
                      </Typography>
                    </Box>
                  </Box>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Employee Details */}
        <Grid item xs={12} md={8} sx={{ width: "100%" }}>
          {employee.structure?.length > 0 ? (
            <Grid container spacing={3} sx={{ width: "100%" }}>
              {employee.structure.map((group) => {
                const groupLabel = group.customize_group_label || group.label || "Unnamed Group";
                const filteredFields = (group.fields || []).filter((field) =>
                  (field.customize_field_label || field.label).toLowerCase() !== "password"
                );
                
                if (filteredFields.length === 0) return null;

                const categorizedFields = categorizeFields(filteredFields);

                return (
                  <Grid item xs={12} key={group.id} sx={{ width: "100%" }}>
                    <Card elevation={2} sx={{ width: "100%" }}>
                      <CardContent sx={{ width: "100%" }}>
                        <Typography 
                          variant="h6" 
                          sx={{ 
                            mb: 3, 
                            display: "flex", 
                            alignItems: "center",
                            color: "primary.main",
                            fontWeight: 600
                          }}
                        >
                          <PersonIcon sx={{ mr: 1, color: "primary.main" }} />
                          {groupLabel}
                        </Typography>
                        
                        {/* Contact Information */}
                        {categorizedFields.contact.length > 0 && (
                          <Box sx={{ mb: 3 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: "primary.main" }}>
                              Contact Information
                            </Typography>
                            <Grid container spacing={2} sx={{ width: "100%" }}>
                              {categorizedFields.contact.map((field) => {
                                const label = field.customize_field_label || field.label || "Unknown Field";
                                const value = employee.answers?.[group.id]?.[field.id] ?? "N/A";
                                const isFile = field.type === "file";
                                const cleanedLabel = isFile ? label.replace(/^Upload\s+/i, "") : label;
                                const fileUrl = isFile && value !== "N/A" ? `${BASE_FILE_URL}${value}` : null;

                                return (
                                  <Grid item xs={12} sm={6} key={field.id} sx={{ width: "100%" }}>
                                    <Box sx={{ 
                                      p: 2, 
                                      border: "1px solid", 
                                      borderColor: "divider", 
                                      borderRadius: 1,
                                      backgroundColor: "background.paper",
                                      width: "100%",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 1
                                    }}>
                                      {getFieldIcon(label)}
                                      <Box sx={{ flex: 1 }}>
                                        <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                                          {cleanedLabel}
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                          {isFile ? (
                                            fileUrl ? (
                                              <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                View File
                                              </a>
                                            ) : (
                                              "Not specified"
                                            )
                                          ) : (
                                            formatFieldValue(value, label)
                                          )}
                                        </Typography>
                                      </Box>
                                    </Box>
                                  </Grid>
                                );
                              })}
                            </Grid>
                          </Box>
                        )}

                        {/* Personal Information */}
                        {categorizedFields.personal.length > 0 && (
                          <Box sx={{ mb: 3 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: "primary.main" }}>
                              Personal Information
                            </Typography>
                            <Grid container spacing={2} sx={{ width: "100%" }}>
                              {categorizedFields.personal.map((field) => {
                                const label = field.customize_field_label || field.label || "Unknown Field";
                                const value = employee.answers?.[group.id]?.[field.id] ?? "N/A";
                                const isFile = field.type === "file";
                                const cleanedLabel = isFile ? label.replace(/^Upload\s+/i, "") : label;
                                const fileUrl = isFile && value !== "N/A" ? `${BASE_FILE_URL}${value}` : null;

                                return (
                                  <Grid item xs={12} sm={6} key={field.id} sx={{ width: "100%" }}>
                                    <Box sx={{ 
                                      p: 2, 
                                      border: "1px solid", 
                                      borderColor: "divider", 
                                      borderRadius: 1,
                                      backgroundColor: "background.paper",
                                      width: "100%",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 1
                                    }}>
                                      {getFieldIcon(label)}
                                      <Box sx={{ flex: 1 }}>
                                        <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                                          {cleanedLabel}
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                          {isFile ? (
                                            fileUrl ? (
                                              <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                View File
                                              </a>
                                            ) : (
                                              "Not specified"
                                            )
                                          ) : (
                                            formatFieldValue(value, label)
                                          )}
                                        </Typography>
                                      </Box>
                                    </Box>
                                  </Grid>
                                );
                              })}
                            </Grid>
                          </Box>
                        )}

                        {/* Work Information */}
                        {categorizedFields.work.length > 0 && (
                          <Box sx={{ mb: 3 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: "primary.main" }}>
                              Work Information
                            </Typography>
                            <Grid container spacing={2} sx={{ width: "100%" }}>
                              {categorizedFields.work.map((field) => {
                                const label = field.customize_field_label || field.label || "Unknown Field";
                                const value = employee.answers?.[group.id]?.[field.id] ?? "N/A";
                                const isFile = field.type === "file";
                                const cleanedLabel = isFile ? label.replace(/^Upload\s+/i, "") : label;
                                const fileUrl = isFile && value !== "N/A" ? `${BASE_FILE_URL}${value}` : null;

                                return (
                                  <Grid item xs={12} sm={6} key={field.id} sx={{ width: "100%" }}>
                                    <Box sx={{ 
                                      p: 2, 
                                      border: "1px solid", 
                                      borderColor: "divider", 
                                      borderRadius: 1,
                                      backgroundColor: "background.paper",
                                      width: "100%",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 1
                                    }}>
                                      {getFieldIcon(label)}
                                      <Box sx={{ flex: 1 }}>
                                        <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                                          {cleanedLabel}
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                          {isFile ? (
                                            fileUrl ? (
                                              <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                View File
                                              </a>
                                            ) : (
                                              "Not specified"
                                            )
                                          ) : (
                                            formatFieldValue(value, label)
                                          )}
                                        </Typography>
                                      </Box>
                                    </Box>
                                  </Grid>
                                );
                              })}
                            </Grid>
                          </Box>
                        )}

                        {/* Other Information */}
                        {categorizedFields.other.length > 0 && (
                          <Box sx={{ mb: 3 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: "primary.main" }}>
                              Additional Information
                            </Typography>
                            <Grid container spacing={2} sx={{ width: "100%" }}>
                              {categorizedFields.other.map((field) => {
                                const label = field.customize_field_label || field.label || "Unknown Field";
                                const value = employee.answers?.[group.id]?.[field.id] ?? "N/A";
                                const isFile = field.type === "file";
                                const cleanedLabel = isFile ? label.replace(/^Upload\s+/i, "") : label;
                                const fileUrl = isFile && value !== "N/A" ? `${BASE_FILE_URL}${value}` : null;

                                return (
                                  <Grid item xs={12} sm={6} key={field.id} sx={{ width: "100%" }}>
                                    <Box sx={{ 
                                      p: 2, 
                                      border: "1px solid", 
                                      borderColor: "divider", 
                                      borderRadius: 1,
                                      backgroundColor: "background.paper",
                                      width: "100%",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 1
                                    }}>
                                      {getFieldIcon(label)}
                                      <Box sx={{ flex: 1 }}>
                                        <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                                          {cleanedLabel}
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                          {isFile ? (
                                            fileUrl ? (
                                              <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                View File
                                              </a>
                                            ) : (
                                              "Not specified"
                                            )
                                          ) : (
                                            formatFieldValue(value, label)
                                          )}
                                        </Typography>
                                      </Box>
                                    </Box>
                                  </Grid>
                                );
                              })}
                            </Grid>
                          </Box>
                        )}

                        {/* Sub-Groups */}
                        {(group.subGroups || []).map((subGroup) => {
                          const subGroupLabel = subGroup.customize_group_label || subGroup.label || "Unnamed Sub-Group";
                          const filteredSubFields = (subGroup.fields || []).filter((field) =>
                            (field.customize_field_label || field.label).toLowerCase() !== "password"
                          );
                          
                          if (filteredSubFields.length === 0) return null;

                          return (
                            <Box key={subGroup.id} sx={{ mt: 4, width: "100%" }}>
                              <Divider sx={{ mb: 3 }} />
                              <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 3, color: "primary.main" }}>
                                {subGroupLabel}
                              </Typography>
                              <Grid container spacing={2} sx={{ width: "100%" }}>
                                {filteredSubFields.map((field) => {
                                  const label = field.customize_field_label || field.label || "Unknown Field";
                                  const value = employee.answers?.[subGroup.id]?.[field.id] ?? "N/A";
                                  const isFile = field.type === "file";
                                  const cleanedLabel = isFile ? label.replace(/^Upload\s+/i, "") : label;
                                  const fileUrl = isFile && value !== "N/A" ? `${BASE_FILE_URL}${value}` : null;

                                  return (
                                    <Grid item xs={12} sm={6} key={field.id} sx={{ width: "100%" }}>
                                      <Box sx={{ 
                                        p: 2, 
                                        border: "1px solid", 
                                        borderColor: "divider", 
                                        borderRadius: 1,
                                        backgroundColor: "background.paper",
                                        width: "100%",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 1
                                      }}>
                                        {getFieldIcon(label)}
                                        <Box sx={{ flex: 1 }}>
                                          <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                                            {cleanedLabel}
                                          </Typography>
                                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                            {isFile ? (
                                              fileUrl ? (
                                                <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                                                  View File
                                                </a>
                                              ) : (
                                                "Not specified"
                                              )
                                            ) : (
                                              formatFieldValue(value, label)
                                            )}
                                          </Typography>
                                        </Box>
                                      </Box>
                                    </Grid>
                                  );
                                })}
                              </Grid>
                            </Box>
                          );
                        })}
                      </CardContent>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          ) : (
            <Card elevation={2} sx={{ width: "100%" }}>
              <CardContent sx={{ width: "100%" }}>
                <Typography variant="body1" color="text.secondary" sx={{ textAlign: "center", py: 4 }}>
                  No structure data available
                </Typography>
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>

      {/* Modals */}
      <DeleteConfirmationDialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        data={employeeName}
      />
      <ProgressModal
        open={progressModalOpen}
        message="Deleting employee... Please wait..."
      />
      <SuccessErrorModal
        open={successErrorModal.open}
        onClose={handleSuccessErrorClose}
        type={successErrorModal.type}
        message={successErrorModal.message}
      />
    </Box>
  );
};

export default ViewEmployee;
