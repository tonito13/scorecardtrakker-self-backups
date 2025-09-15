import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  Button,
  LinearProgress,
  Divider,
  Card,
  CardContent,
  Chip,
  Alert,
  Breadcrumbs,
  Link,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Grid,
  Snackbar,
  IconButton,
} from "@mui/material";
import { 
  ArrowBack, 
  Assessment as AssessmentIcon,
  Grade as GradeIcon,
  Save as SaveIcon,
  Schedule as ScheduleIcon,
  Delete as DeleteIcon,
  Lock as LockIcon,
} from "@mui/icons-material";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { AxiosInstance } from "../utils/AxiosInstance";
import dayjs from "dayjs";

const EvaluateScorecard = () => {
  const axios = AxiosInstance();
  const { scorecard_unique_id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();


  // State management
  const [scorecard, setScorecard] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "info",
  });

  // Form state
  const [grade, setGrade] = useState("");
  const [notes, setNotes] = useState("");
  const [employees, setEmployees] = useState([]);
  const [gradeError, setGradeError] = useState("");

  // Determine breadcrumb path based on navigation state
  const isFromMyTeamScorecards = location.state?.from === 'my-team-scorecards';


  // Fetch scorecard data
  const fetchScorecardData = async () => {
    try {
      const response = await axios.post("/scorecards/getScorecardData.json", {
        scorecard_unique_id,
      });

      if (!response.data.success) {
        throw new Error(response.data.message || "Failed to fetch scorecard data");
      }

      setScorecard(response.data.data);
    } catch (error) {
      console.error("Error fetching scorecard data:", error);
      setError(error.message || "Failed to load scorecard data");
    }
  };

  // Fetch employees for name lookup
  const fetchEmployees = async () => {
    try {
      const response = await axios.get("/employees/getEmployees.json");
      if (response.data.success) {
        setEmployees(response.data.data || []);
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
      // Don't set error state for employees, just log it
    }
  };

  // Fetch evaluations
  const fetchEvaluations = useCallback(async () => {
    try {
      const response = await axios.get("/scorecard-evaluations/getScorecardEvaluations.json", {
        params: { scorecard_unique_id },
      });

      if (response.data.success) {
        const evaluationsData = response.data.data || [];
        setEvaluations(evaluationsData);
      }
    } catch (error) {
      console.error("Error in fetchEvaluations:", error);
      setEvaluations([]);
    }
  }, [axios, scorecard_unique_id]);

  // Load data on component mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        await fetchScorecardData();
        await fetchEmployees();
        await fetchEvaluations();
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [scorecard_unique_id]);

  const handleBack = () => {
    if (isFromMyTeamScorecards) {
      navigate("/my-scorecards");
    } else {
      navigate("/scorecards");
    }
  };

  // Clear form after successful submission
  const clearForm = () => {
    setGrade("");
    setNotes("");
    setGradeError("");
  };

  // Validate grade input
  const validateGrade = (value) => {
    const maxPoints = parseInt(getMaxPoints()) || 100;
    const numValue = parseFloat(value);
    
    if (value === "" || value === null || value === undefined) {
      setGradeError("");
      return true;
    }
    
    if (isNaN(numValue)) {
      setGradeError("Please enter a valid number");
      return false;
    }
    
    if (numValue < 0) {
      setGradeError(`Grade cannot be less than 0`);
      return false;
    }
    
    if (numValue > maxPoints) {
      setGradeError(`Grade cannot exceed ${maxPoints} points`);
      return false;
    }
    
    setGradeError("");
    return true;
  };

  // Handle grade input change
  const handleGradeChange = (e) => {
    const value = e.target.value;
    setGrade(value);
    validateGrade(value);
  };

  // Delete evaluation
  const handleDeleteEvaluation = async (evaluationId) => {
    console.log("🔍 DEBUG: handleDeleteEvaluation called with evaluationId:", evaluationId);
    
    if (!window.confirm("Are you sure you want to delete this evaluation?")) {
      console.log("🔍 DEBUG: User cancelled deletion");
      return;
    }

    console.log("🔍 DEBUG: User confirmed deletion, proceeding...");

    try {
      console.log("🔍 DEBUG: Making DELETE request to:", "/scorecard-evaluations/deleteScorecardEvaluation.json");
      console.log("🔍 DEBUG: Request data:", { id: evaluationId });
      
      const response = await axios.delete(`/scorecard-evaluations/deleteScorecardEvaluation.json`, {
        data: { id: evaluationId }
      });

      console.log("🔍 DEBUG: Delete response received:", {
        status: response.status,
        statusText: response.statusText,
        data: response.data,
        headers: response.headers
      });

      if (response.data.success) {
        console.log("🔍 DEBUG: Evaluation deleted successfully");
        setSnackbar({
          open: true,
          message: "Evaluation deleted successfully",
          severity: "success",
        });
        
        // Refresh evaluations list
        console.log("🔍 DEBUG: Refreshing evaluations after deletion...");
        await fetchEvaluations();
        console.log("🔍 DEBUG: Evaluations refreshed after deletion");
      } else {
        console.log("🔍 DEBUG: Backend returned success: false", response.data);
        throw new Error(response.data.message || "Failed to delete evaluation");
      }
    } catch (error) {
      console.error("🔍 DEBUG: Error in handleDeleteEvaluation:", error);
      console.error("🔍 DEBUG: Error details:", {
        message: error.message,
        response: error.response,
        request: error.request,
        config: error.config
      });
      
      if (error.response) {
        console.error("🔍 DEBUG: Error response details:", {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data,
          headers: error.response.headers
        });
      }
      
      setSnackbar({
        open: true,
        message: error.response?.data?.message || error.message || "Failed to delete evaluation",
        severity: "error",
      });
    }
  };


  // Save evaluation
  const handleSaveEvaluation = async () => {
    const maxPoints = parseInt(getMaxPoints()) || 100;
    const numGrade = parseFloat(grade);
    
    if (!grade || grade === "") {
      setSnackbar({
        open: true,
        message: "Please enter a grade",
        severity: "error",
      });
      return;
    }
    
    if (isNaN(numGrade)) {
      setSnackbar({
        open: true,
        message: "Please enter a valid number for the grade",
        severity: "error",
      });
      return;
    }
    
    if (numGrade < 0) {
      setSnackbar({
        open: true,
        message: `Grade cannot be less than 0`,
        severity: "error",
      });
      return;
    }
    
    if (numGrade > maxPoints) {
      setSnackbar({
        open: true,
        message: `Grade cannot exceed ${maxPoints} points`,
        severity: "error",
      });
      return;
    }

    setSaving(true);
    
    try {
      const evaluationData = {
        scorecard_unique_id,
        grade: parseFloat(grade),
        notes: notes || "",
        evaluation_date: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      };

      const response = await axios.post("/scorecard-evaluations/createScorecardEvaluation.json", evaluationData);

      if (response.data.success) {
        setSnackbar({
          open: true,
          message: "Evaluation saved successfully",
          severity: "success",
        });
        
        // Clear form and refresh evaluations list
        clearForm();
        await fetchEvaluations();
      } else {
        throw new Error(response.data.message || "Failed to save evaluation");
      }
    } catch (error) {
      console.error("Error in handleSaveEvaluation:", error);
      
      setSnackbar({
        open: true,
        message: error.response?.data?.message || error.message || "Failed to save evaluation",
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };


  // Get employee name from username
  const getEmployeeName = (username) => {
    if (!username || !employees.length) {
      return "N/A";
    }
    
    // Look up by username
    const employee = employees.find(emp => emp.username === username);
    
    return employee ? `${employee.first_name} ${employee.last_name}` : "Unknown Employee";
  };

  // Get scorecard code from answers (handle nested structure)
  const getScorecardCode = () => {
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
    return flatAnswerKeys.length > 0 ? String(flatAnswers[flatAnswerKeys[0]]) : "N/A";
  };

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

  // Get deadline from answers (handle nested structure)
  const getDeadline = () => {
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
    return flatAnswerKeys.length > 3 ? String(flatAnswers[flatAnswerKeys[3]]) : "N/A";
  };

  if (loading) {
    return (
      <Box>
        <LinearProgress sx={{ position: "fixed", top: 0, left: 0, width: "100%", zIndex: 9999 }} />
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "50vh" }}>
          <Typography>Loading...</Typography>
        </Box>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ width: "100%", py: 4, px: 3 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button variant="contained" onClick={handleBack}>
          Go Back
        </Button>
      </Box>
    );
  }

  if (!scorecard) {
    return (
      <Box sx={{ width: "100%", py: 4, px: 3 }}>
        <Alert severity="warning" sx={{ mb: 2 }}>
          Scorecard data not available. Please try again.
        </Alert>
        <Button variant="contained" onClick={handleBack}>
          Go Back
        </Button>
      </Box>
    );
  }

  const scorecardCode = getScorecardCode();
  const maxPoints = getMaxPoints();
  const deadline = getDeadline();

  return (
    <Box sx={{ width: "100%", py: 4, px: 3 }}>
        {/* Header with breadcrumbs */}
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
            <Typography color="text.primary" sx={{ display: "flex", alignItems: "center" }}>
              <GradeIcon sx={{ mr: 0.5, fontSize: 20 }} />
              Evaluate Scorecard
            </Typography>
          </Breadcrumbs>

          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3, width: "100%" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
                Evaluate Scorecard
              </Typography>
              <Chip 
                label="Evaluation" 
                color="primary" 
                size="small"
                icon={<GradeIcon />}
              />
            </Box>
            
            <Button
              variant="outlined"
              startIcon={<ArrowBack />}
              onClick={handleBack}
            >
              Back
            </Button>
          </Box>
        </Box>

        {/* Scorecard Details Card */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <AssessmentIcon color="primary" />
              Scorecard Details
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Scorecard Code
                  </Typography>
                  <Typography variant="h6" fontWeight="bold">
                    {scorecardCode}
                  </Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Assigned Employee
                  </Typography>
                  <Typography variant="h6" fontWeight="bold">
                    {getEmployeeName(scorecard?.assigned_employee_username)}
                  </Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Deadline
                  </Typography>
                  <Typography variant="h6" fontWeight="bold">
                    {deadline}
                  </Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Maximum Points
                  </Typography>
                  <Typography variant="h6" fontWeight="bold">
                    {maxPoints}
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Grading Interface Card */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <GradeIcon color="primary" />
              Add New Evaluation
            </Typography>
            <Divider sx={{ mb: 3 }} />

            {/* Grading Form */}
            <Card sx={{ border: "2px solid", borderColor: "primary.main" }}>
              <CardContent>
                  
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      label={`Grade (0 - ${maxPoints} Points)`}
                      type="number"
                      value={grade}
                      onChange={handleGradeChange}
                      error={!!gradeError}
                      helperText={gradeError}
                      inputProps={{ 
                        min: 0, 
                        max: parseInt(maxPoints) || 100, 
                        step: 0.1 
                      }}
                    />
                  </Grid>
                  
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      label="Notes"
                      multiline
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Enter evaluation notes and comments..."
                    />
                  </Grid>
                  
                  <Grid size={{ xs: 12 }}>
                    <Box sx={{ display: "flex", gap: 2, justifyContent: "flex-end" }}>
                      <Button
                        variant="outlined"
                        onClick={clearForm}
                        disabled={saving}
                      >
                        Clear Form
                      </Button>
                      <Button
                        variant="contained"
                        startIcon={<SaveIcon />}
                        onClick={handleSaveEvaluation}
                        disabled={saving || !grade || !!gradeError}
                      >
                        {saving ? "Saving..." : "Save Evaluation"}
                      </Button>
                    </Box>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </CardContent>
        </Card>

        {/* Evaluations Summary Card */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <ScheduleIcon color="primary" />
              Evaluations Summary
            </Typography>
            <Divider sx={{ mb: 2 }} />
            
            {evaluations.length > 0 ? (
              <Box>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: 'text.primary' }}>
                  Evaluation Summary
                </Typography>
                
                {/* Table Header */}
                <Box sx={{ 
                  display: 'grid', 
                  gridTemplateColumns: '1fr 1fr 2fr auto', 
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
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                    Actions
                  </Typography>
                </Box>

                {/* Table Body */}
                <Box sx={{ maxHeight: 300, overflowY: 'auto' }}>
                  {evaluations
                    .sort((a, b) => new Date(b.evaluation_date) - new Date(a.evaluation_date))
                    .map((evaluation, index) => {
                      const maxPoints = getMaxPoints();
                      const percentage = maxPoints ? ((evaluation.grade / maxPoints) * 100).toFixed(2) : '0.00';
                      const rawDate = evaluation.evaluation_date;
                      // Parse as local time to avoid UTC conversion
                      const parsedDate = dayjs(rawDate.replace('+00:00', ''));
                      const evaluationDateTime = parsedDate.format('MMM DD, YYYY [at] h:mm A');
                      
                      return (
                        <Box
                          key={evaluation.id}
                          sx={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr 2fr auto',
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
                            {maxPoints && ` / ${maxPoints} points (${percentage}%)`}
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'text.primary', fontStyle: 'italic' }}>
                            {evaluation.notes || 'No notes provided'}
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleDeleteEvaluation(evaluation.id)}
                              sx={{ 
                                '&:hover': { 
                                  backgroundColor: 'error.light',
                                  color: 'error.contrastText'
                                }
                              }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        </Box>
                      );
                    })}
                </Box>
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No evaluations yet. Use the form above to add your first evaluation.
              </Typography>
            )}
          </CardContent>
        </Card>

        {/* Snackbar for notifications */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          <Alert
            onClose={() => setSnackbar({ ...snackbar, open: false })}
            severity={snackbar.severity}
            sx={{ width: "100%" }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
  );
};

export default EvaluateScorecard;
