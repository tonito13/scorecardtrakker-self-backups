import React, { useEffect, useState, useCallback } from "react";
import dayjs from "dayjs";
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
import { Grid } from "@mui/material";
import { 
  ArrowBack, 
  Edit, 
  Delete, 
  Refresh as RefreshIcon,
  Assessment as AssessmentIcon,
  Code as CodeIcon,
  Timeline as TimelineIcon,
  Flag as FlagIcon,
  Star as StarIcon,
  TrendingUp as TrendingUpIcon,
  Schedule as ScheduleIcon,
  Person as PersonIcon,
  Visibility as VisibilityIcon,
  Group as GroupIcon,
} from "@mui/icons-material";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { AxiosInstance } from "../utils/AxiosInstance";
import DeleteConfirmationDialog from "./DeleteConfirmationDialog";
import ProgressModal from "./ProgressModal";
import SuccessErrorModal from "./SuccessErrorModal";

const ViewScorecard = () => {
  const axios = AxiosInstance();
  const { scorecard_unique_id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [scorecard, setScorecard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [successErrorModal, setSuccessErrorModal] = useState({
    open: false,
    type: "",
    message: "",
  });

  // Additional state for employee, parent, and child scorecards
  const [employees, setEmployees] = useState([]);
  const [parentScorecard, setParentScorecard] = useState(null);
  const [childScorecards, setChildScorecards] = useState([]);
  const [loadingAdditionalData, setLoadingAdditionalData] = useState(false);

  // Get maximum points from answers (handle nested structure)
  const getMaxPoints = () => {
    if (!scorecard?.answers) return "N/A";
    
    const answers = typeof scorecard.answers === 'string' 
      ? JSON.parse(scorecard.answers) 
      : scorecard.answers;
    
    // Handle nested structure (group ID -> field ID -> value)
    let flatAnswers = {};
    if (typeof answers === 'object' && answers !== null) {
      const answerKeys = Object.keys(answers);
      if (answerKeys.length > 0) {
        // Check if the first key looks like a group ID (long number) or if it's already flat
        const firstKey = answerKeys[0];
        if (typeof answers[firstKey] === 'object' && answers[firstKey] !== null) {
          // It's nested, flatten it
          answerKeys.forEach(groupId => {
            if (typeof answers[groupId] === 'object' && answers[groupId] !== null) {
              Object.assign(flatAnswers, answers[groupId]);
            }
          });
        } else {
          // It's already flat
          flatAnswers = answers;
        }
      }
    }
    
    const flatAnswerKeys = Object.keys(flatAnswers);
    return flatAnswerKeys.length > 4 ? String(flatAnswers[flatAnswerKeys[4]]) : "N/A";
  };

  const fetchScorecard = async () => {
    if (!scorecard_unique_id) {
      setError("Missing scorecard unique ID");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await axios.post(
        "/scorecards/getScorecardData.json",
        { scorecard_unique_id },
        { headers: { "Content-Type": "application/json" } }
      );

      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.message || "Unable to fetch scorecard data");
      }

      setScorecard(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load scorecard details"
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await axios.get("/employees/getEmployees.json");
      if (response.data.success) {
        const employeeData = response.data.data || [];
        setEmployees(employeeData);
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const fetchParentScorecard = async (parentScorecardId) => {
    if (!parentScorecardId) return;
    
    try {
      // First, get all scorecards to find the parent by its answer_id
      const response = await axios.get("/scorecards/getScorecardsData.json", {
        params: { page: 1, limit: 1000 }
      });
      
      if (response.data.success) {
        const allScorecards = response.data.data.records || [];
        
        // Find the parent scorecard by its answer_id
        const parent = allScorecards.find(scorecard => 
          scorecard.answer_id == parentScorecardId
        );
        
        if (parent) {
          // Now fetch the full parent scorecard data with assigned employee info
          const parentResponse = await axios.post("/scorecards/getScorecardData.json", {
            scorecard_unique_id: parent.scorecard_unique_id
          });
          
          if (parentResponse.data.success && parentResponse.data.data) {
            // Extract scorecard_code from answers like the main scorecard does
            const parentData = parentResponse.data.data;
            const answers = parentData.answers || {};
            let flatAnswers = {};
            
            // If answers is nested (has group IDs), flatten it
            if (typeof answers === 'object' && answers !== null) {
              const answerKeys = Object.keys(answers);
              if (answerKeys.length > 0) {
                const firstKey = answerKeys[0];
                if (typeof answers[firstKey] === 'object' && answers[firstKey] !== null) {
                  // It's nested, flatten it
                  answerKeys.forEach(groupId => {
                    if (typeof answers[groupId] === 'object' && answers[groupId] !== null) {
                      Object.assign(flatAnswers, answers[groupId]);
                    }
                  });
                } else {
                  // It's already flat
                  flatAnswers = answers;
                }
              }
            }
            
            // Get scorecard_code from flattened answers using the first key
            const flatAnswerKeys = Object.keys(flatAnswers);
            if (flatAnswerKeys.length > 0) {
              parentData.scorecard_code = flatAnswers[flatAnswerKeys[0]] || "N/A";
            }
            
            setParentScorecard(parentData);
          } else {
            // Fallback to the basic parent data if full data fetch fails
            setParentScorecard(parent);
          }
        }
      }
    } catch (error) {
      console.error("Error fetching parent scorecard:", error);
    }
  };

  const fetchChildScorecards = async (currentScorecardId) => {
    if (!currentScorecardId) return;
    
    try {
      // Use the team scorecards endpoint to get all child scorecards
      const response = await axios.get("/scorecards/getMyTeamScorecardsData.json", {
        params: { page: 1, limit: 1000 }
      });
      
      if (response.data.success) {
        const allScorecards = response.data.data.records || response.data.data || [];
        
        // Filter child scorecards that have this scorecard as parent
        const children = allScorecards.filter(child => 
          child.parent_scorecard_id == currentScorecardId
        );
        
        setChildScorecards(children);
      }
    } catch (error) {
      console.error("Error fetching child scorecards:", error);
    }
  };

  const fetchAdditionalData = async (scorecardData) => {
    setLoadingAdditionalData(true);
    try {
      // Fetch employees
      await fetchEmployees();
      
      // Fetch parent scorecard if this is a child scorecard
      const parentId = scorecardData.parent_scorecard_id || scorecardData.parent_scorecard;
      if (parentId) {
        await fetchParentScorecard(parentId);
      }
      
      // Fetch child scorecards if this is a parent scorecard
      if (scorecardData.answer_id) {
        await fetchChildScorecards(scorecardData.answer_id);
      }
    } catch (error) {
      console.error("Error fetching additional data:", error);
    } finally {
      setLoadingAdditionalData(false);
    }
  };

  // Fetch evaluations
  const fetchEvaluations = useCallback(async () => {
    try {
      const response = await axios.get("/scorecard-evaluations/getScorecardEvaluations.json", {
        params: { scorecard_unique_id },
      });

      if (response.data.success) {
        setEvaluations(response.data.data || []);
      }
    } catch (error) {
      console.error("Error fetching evaluations:", error);
      setEvaluations([]);
    }
  }, [axios, scorecard_unique_id]);

  useEffect(() => {
    fetchScorecard();
  }, [scorecard_unique_id]);

  useEffect(() => {
    if (scorecard_unique_id) {
      fetchEvaluations();
    }
  }, [scorecard_unique_id]);

  // Fetch additional data when scorecard is loaded
  useEffect(() => {
    if (scorecard) {
      fetchAdditionalData(scorecard);
    }
  }, [scorecard]);

  const formatFieldValue = (value, fieldLabel) => {
    if (value === null || value === undefined || value === "") {
      return "Not specified";
    }
    if (typeof value === "boolean") {
      return value ? "Yes" : "No";
    }
    
    return value;
  };

  const getFieldIcon = (fieldLabel) => {
    const label = fieldLabel.toLowerCase();
    if (label.includes("code")) return <CodeIcon />;
    if (label.includes("strategies") || label.includes("tactics")) return <TimelineIcon />;
    if (label.includes("measures")) return <TrendingUpIcon />;
    if (label.includes("deadline")) return <ScheduleIcon />;
    if (label.includes("points")) return <StarIcon />;
    if (label.includes("weight")) return <FlagIcon />;
    return <AssessmentIcon />;
  };

  const getEmployeeName = (username) => {
    if (!username) {
      return "N/A";
    }
    
    if (!employees.length) {
      return "Loading..."; // Show loading state instead of username
    }
    
    // Look up by username
    const employee = employees.find(emp => emp.username === username);
    
    return employee ? `${employee.first_name} ${employee.last_name}` : "Unknown Employee";
  };

  const handleViewScorecard = (scorecardUniqueId) => {
    navigate(`/scorecards/view/${scorecardUniqueId}`);
  };

  const categorizeFields = (fields) => {
    const categories = {
      basic: [],
      performance: [],
      other: []
    };

    fields.forEach(field => {
      const label = (field.customize_field_label || field.label || "").toLowerCase();
      
      if (label.includes("code")) {
        categories.basic.push(field);
      } else if (label.includes("strategies") || label.includes("tactics") || 
                 label.includes("measures") || label.includes("points") || 
                 label.includes("weight")) {
        categories.performance.push(field);
      } else if (label.includes("deadline")) {
        categories.basic.push(field);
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
          <Grid size={{ xs: 12, md: 6 }} key={item} sx={{ width: "100%" }}>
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
      const response = await axios.post("/scorecards/deleteScorecard.json", {
        scorecard_unique_id,
      });
      if (!response.data.success) {
        throw new Error(response.data.message || "Failed to delete scorecard");
      }
      setSuccessErrorModal({
        open: true,
        type: "success",
        message: `Scorecard deleted successfully!`,
      });
      setTimeout(() => navigate("/scorecards"), 2000);
    } catch (error) {
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: error.message || "Failed to delete scorecard. Please try again.",
      });
    } finally {
      setProgressModalOpen(false);
    }
  };

  const handleDeleteCancel = () => setDeleteDialogOpen(false);
  const handleSuccessErrorClose = () => setSuccessErrorModal({ open: false, type: "", message: "" });
  const handleEdit = () => navigate(`/scorecards/edit/${scorecard_unique_id}`);
  const handleBack = () => {
    if (isFromMyTeamScorecards) {
      navigate("/my-scorecards");
    } else if (isFromHierarchy) {
      navigate("/scorecards/hierarchy");
    } else {
      navigate("/scorecards");
    }
  };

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
                onClick={fetchScorecard}
              >
                <RefreshIcon />
              </IconButton>
            </Tooltip>
          }
        >
          <AlertTitle>Error Loading Scorecard</AlertTitle>
          {error}
        </Alert>
        <Box sx={{ textAlign: "center", mt: 4, width: "100%" }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Unable to load scorecard details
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

  if (!scorecard) {
    return (
      <Box sx={{ width: "100%", py: 4, px: 3 }}>
        <Alert severity="warning" sx={{ mb: 3, width: "100%" }}>
          <AlertTitle>Scorecard Not Found</AlertTitle>
          The requested scorecard could not be found.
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

  // Extract key information from scorecard data
  let scorecardCode = "N/A";
  let strategies = "N/A";
  let measures = "N/A";
  let deadline = "N/A";
  let points = "N/A";
  let weight = "N/A";

  // Handle nested answers structure (group ID -> field ID -> value)
  const answers = scorecard.answers || {};
  let flatAnswers = {};
  
  // If answers is nested (has group IDs), flatten it
  if (typeof answers === 'object' && answers !== null) {
    const answerKeys = Object.keys(answers);
    if (answerKeys.length > 0) {
      // Check if the first key looks like a group ID (long number) or if it's already flat
      const firstKey = answerKeys[0];
      if (typeof answers[firstKey] === 'object' && answers[firstKey] !== null) {
        // It's nested, flatten it
        answerKeys.forEach(groupId => {
          if (typeof answers[groupId] === 'object' && answers[groupId] !== null) {
            Object.assign(flatAnswers, answers[groupId]);
          }
        });
      } else {
        // It's already flat
        flatAnswers = answers;
      }
    }
  }

  // Get values from flattened answers using the same index-based approach as the list view
  const flatAnswerKeys = Object.keys(flatAnswers);
  if (flatAnswerKeys.length > 0) {
    scorecardCode = flatAnswers[flatAnswerKeys[0]] || "N/A";
    if (flatAnswerKeys.length > 1) strategies = flatAnswers[flatAnswerKeys[1]] || "N/A";
    if (flatAnswerKeys.length > 2) measures = flatAnswers[flatAnswerKeys[2]] || "N/A";
    if (flatAnswerKeys.length > 3) deadline = flatAnswers[flatAnswerKeys[3]] || "N/A";
    if (flatAnswerKeys.length > 4) points = flatAnswers[flatAnswerKeys[4]] || "N/A";
    if (flatAnswerKeys.length > 5) weight = flatAnswers[flatAnswerKeys[5]] || "N/A";
  }

  const scorecardName = scorecardCode !== "N/A" ? scorecardCode : "Unknown Scorecard";
  
  // Determine breadcrumb path based on navigation state
  const isFromMyTeamScorecards = location.state?.from === 'my-team-scorecards';
  const isFromHierarchy = location.state?.from === 'hierarchy';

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
              navigate('/');
            }}
            sx={{ display: "flex", alignItems: "center", cursor: "pointer", textDecoration: "none" }}
          >
            <AssessmentIcon sx={{ mr: 0.5, fontSize: 20 }} />
            Home
          </Link>
          {isFromMyTeamScorecards ? (
            <Link
              color="inherit"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                navigate('/my-scorecards');
              }}
              sx={{ display: "flex", alignItems: "center", cursor: "pointer", textDecoration: "none" }}
            >
              <AssessmentIcon sx={{ mr: 0.5, fontSize: 20 }} />
              My Team Scorecards
            </Link>
          ) : isFromHierarchy ? (
            <Link
              color="inherit"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                navigate('/scorecards/hierarchy');
              }}
              sx={{ display: "flex", alignItems: "center", cursor: "pointer", textDecoration: "none" }}
            >
              <AssessmentIcon sx={{ mr: 0.5, fontSize: 20 }} />
              Scorecard Hierarchy
            </Link>
          ) : (
            <Link
              color="inherit"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                navigate('/scorecards');
              }}
              sx={{ display: "flex", alignItems: "center", cursor: "pointer", textDecoration: "none" }}
            >
              <AssessmentIcon sx={{ mr: 0.5, fontSize: 20 }} />
              Scorecards
            </Link>
          )}
          <Typography color="text.primary">{scorecardName}</Typography>
        </Breadcrumbs>

        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3, width: "100%" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
              {scorecardName}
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
                onClick={fetchScorecard} 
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
            
            <Tooltip title="Edit scorecard">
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
            
            <Tooltip title="Delete scorecard">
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
        {/* Scorecard Information Card */}
        <Grid size={12} sx={{ width: "100%" }}>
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
                    sx={{ 
                      width: 120, 
                      height: 120, 
                      mb: 2,
                      border: "3px solid",
                      borderColor: "primary.main",
                      bgcolor: "primary.main"
                    }}
                  >
                    <AssessmentIcon sx={{ fontSize: 60 }} />
                  </Avatar>
                </Badge>
                <Typography variant="h6" sx={{ fontWeight: 600, textAlign: "center" }}>
                  {scorecardName}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
                  Performance Scorecard
                </Typography>
              </Box>
              
              <Divider sx={{ mb: 3 }} />
              
              {/* Quick Info */}
              <Grid container spacing={3} sx={{ width: "100%" }}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: 2, border: "1px solid", borderColor: "divider", borderRadius: 1, backgroundColor: "background.paper" }}>
                    <CodeIcon color="primary" sx={{ fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Scorecard Code
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {formatFieldValue(scorecardCode, "Code")}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
                
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: 2, border: "1px solid", borderColor: "divider", borderRadius: 1, backgroundColor: "background.paper" }}>
                    <ScheduleIcon color="primary" sx={{ fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Deadline
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {formatFieldValue(deadline, "Deadline")}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: 2, border: "1px solid", borderColor: "divider", borderRadius: 1, backgroundColor: "background.paper" }}>
                    <StarIcon color="primary" sx={{ fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Points
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {formatFieldValue(points, "Points")}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: 2, border: "1px solid", borderColor: "divider", borderRadius: 1, backgroundColor: "background.paper" }}>
                    <FlagIcon color="primary" sx={{ fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Weight
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {formatFieldValue(weight, "Weight")}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              </Grid>

              {/* Assigned Employee */}
              <Divider sx={{ my: 3 }} />
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                <PersonIcon color="primary" sx={{ fontSize: 20 }} />
                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Assigned Employee
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {loadingAdditionalData ? "Loading..." : getEmployeeName(scorecard?.assigned_employee_username)}
                  </Typography>
                </Box>
              </Box>

              {/* Parent Scorecard */}
              {(scorecard?.parent_scorecard_id || scorecard?.parent_scorecard) && (
                <>
                  <Divider sx={{ my: 3 }} />
                  <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                      <AssessmentIcon color="primary" sx={{ fontSize: 20 }} />
                      <Typography variant="caption" color="text.secondary" display="block">
                        Parent Scorecard
                      </Typography>
                    </Box>
                    <Stack spacing={1}>
                      <Box sx={{ 
                        display: "flex", 
                        alignItems: "center", 
                        justifyContent: "space-between",
                        p: 1,
                        border: "1px solid",
                        borderColor: "divider",
                        borderRadius: 1,
                        backgroundColor: "background.paper"
                      }}>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {loadingAdditionalData ? "Loading..." : (parentScorecard?.scorecard_code || "Loading...")}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {parentScorecard ? `Assigned to: ${getEmployeeName(parentScorecard.assigned_employee_username)}` : "Loading..."}
                          </Typography>
                        </Box>
                        {parentScorecard && (
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<VisibilityIcon />}
                            onClick={() => handleViewScorecard(parentScorecard.scorecard_unique_id)}
                          >
                            View
                          </Button>
                        )}
                      </Box>
                    </Stack>
                  </Box>
                </>
              )}

              {/* Child Scorecards */}
              {childScorecards.length > 0 && (
                <>
                  <Divider sx={{ my: 3 }} />
                  <Box sx={{ mb: 2 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                      <GroupIcon color="primary" sx={{ fontSize: 20 }} />
                      <Typography variant="caption" color="text.secondary" display="block">
                        Child Scorecards ({childScorecards.length})
                      </Typography>
                    </Box>
                    <Stack spacing={1}>
                      {childScorecards.map((child) => (
                        <Box key={child.scorecard_unique_id} sx={{ 
                          display: "flex", 
                          alignItems: "center", 
                          justifyContent: "space-between",
                          p: 1,
                          border: "1px solid",
                          borderColor: "divider",
                          borderRadius: 1,
                          backgroundColor: "background.paper"
                        }}>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {child.scorecard_code || "Unknown Code"}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Assigned to: {getEmployeeName(child.assigned_employee_username)}
                            </Typography>
                          </Box>
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<VisibilityIcon />}
                            onClick={() => handleViewScorecard(child.scorecard_unique_id)}
                          >
                            View
                          </Button>
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Scorecard Details */}
        <Grid size={12} sx={{ width: "100%" }}>
          <Grid container spacing={3} sx={{ width: "100%" }}>
            {/* Basic Information */}
            <Grid size={12} sx={{ width: "100%" }}>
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
                    <CodeIcon sx={{ mr: 1, color: "primary.main" }} />
                    Basic Information
                  </Typography>
                  
                  <Grid container spacing={2} sx={{ width: "100%" }}>
                    <Grid size={{ xs: 12, sm: 6 }} sx={{ width: "100%" }}>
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
                        <CodeIcon />
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                            Code
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {formatFieldValue(scorecardCode, "Code")}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }} sx={{ width: "100%" }}>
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
                        <ScheduleIcon />
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                            Deadline
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {formatFieldValue(deadline, "Deadline")}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            {/* Performance Information */}
            <Grid size={12} sx={{ width: "100%" }}>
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
                    <TrendingUpIcon sx={{ mr: 1, color: "primary.main" }} />
                    Performance Information
                  </Typography>
                  
                  <Grid container spacing={2} sx={{ width: "100%" }}>
                    <Grid size={12} sx={{ width: "100%" }}>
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
                        <TimelineIcon />
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                            Strategies/Tactics
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {formatFieldValue(strategies, "Strategies/Tactics")}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>

                    <Grid size={12} sx={{ width: "100%" }}>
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
                        <TrendingUpIcon />
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                            Measures
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {formatFieldValue(measures, "Measures")}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }} sx={{ width: "100%" }}>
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
                        <StarIcon />
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                            Points
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {formatFieldValue(points, "Points")}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }} sx={{ width: "100%" }}>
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
                        <FlagIcon />
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                            Weight (%)
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {formatFieldValue(weight, "Weight")}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            {/* Evaluations Summary */}
            <Grid size={12} sx={{ width: "100%" }}>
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
                    <StarIcon sx={{ mr: 1, color: "primary.main" }} />
                    Evaluations Summary
                  </Typography>
                  
                  {evaluations.length > 0 ? (
                    <Box>
                      {/* Table Header */}
                      <Box sx={{ 
                        display: 'grid', 
                        gridTemplateColumns: '1fr 1fr 2fr', 
                        gap: 2, 
                        p: 2, 
                        backgroundColor: 'grey.50',
                        borderRadius: 1,
                        border: '1px solid',
                        borderColor: 'grey.200',
                        mb: 1
                      }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                          Date & Time
                        </Typography>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                          Grade
                        </Typography>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                          Notes
                        </Typography>
                      </Box>

                      {/* Table Body */}
                      <Box sx={{ maxHeight: 300, overflowY: 'auto' }}>
                        {evaluations
                          .sort((a, b) => new Date(b.evaluation_date) - new Date(a.evaluation_date))
                          .map((evaluation, index) => {
                            const maxPoints = getMaxPoints();
                            const percentage = maxPoints && maxPoints !== "N/A" ? ((evaluation.grade / maxPoints) * 100).toFixed(2) : '0.00';
                            const rawDate = evaluation.evaluation_date;
                            // Parse as local time to avoid UTC conversion
                            const parsedDate = dayjs(rawDate.replace('+00:00', ''));
                            const evaluationDateTime = parsedDate.format('MMM DD, YYYY [at] h:mm A');
                            
                            return (
                              <Box
                                key={evaluation.id}
                                sx={{
                                  display: 'grid',
                                  gridTemplateColumns: '1fr 1fr 2fr',
                                  gap: 2,
                                  p: 2,
                                  borderBottom: index < evaluations.length - 1 ? '1px solid' : 'none',
                                  borderColor: 'grey.200',
                                  '&:hover': {
                                    backgroundColor: 'grey.50',
                                  }
                                }}
                              >
                                <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 500 }}>
                                  {evaluationDateTime}
                                </Typography>
                                <Typography variant="body2" sx={{ color: 'text.primary' }}>
                                  <Box component="span" sx={{ fontWeight: 600 }}>
                                    {evaluation.grade}
                                  </Box>
                                  {maxPoints && maxPoints !== "N/A" && ` / ${maxPoints} points (${percentage}%)`}
                                </Typography>
                                <Typography variant="body2" sx={{ color: 'text.primary', fontStyle: 'italic' }}>
                                  {evaluation.notes || 'No notes provided'}
                                </Typography>
                              </Box>
                            );
                          })}
                      </Box>
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                      No evaluations available for this scorecard.
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* Modals */}
      <DeleteConfirmationDialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        data={scorecardName}
      />
      <ProgressModal
        open={progressModalOpen}
        message="Deleting scorecard... Please wait..."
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

export default ViewScorecard;
