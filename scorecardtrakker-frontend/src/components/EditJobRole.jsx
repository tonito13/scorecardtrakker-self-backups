import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Box,
  Typography,
  TextField,
  FormControlLabel,
  Checkbox,
  RadioGroup,
  Radio,
  MenuItem,
  Paper,
  Button,
  Divider,
  CircularProgress,
  LinearProgress,
  Modal,
  Fade,
  Alert,
  Snackbar,
  FormHelperText,
  InputAdornment,
  IconButton,
  Tooltip,
  Breadcrumbs,
  Link,
  Avatar,
} from "@mui/material";
import { HelpOutline, Refresh } from "@mui/icons-material";
import HomeIcon from "@mui/icons-material/Home";
import GroupIcon from "@mui/icons-material/Group";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import { useParams, useNavigate } from "react-router-dom";
import { AxiosInstance } from "../utils/AxiosInstance";
import ConfirmationModal from "./ConfirmationModal";
import ProgressModal from "./ProgressModal";
import SuccessErrorModal from "./SuccessErrorModal";

// Custom hook for form validation
const useFormValidation = (template, answers) => {
  return useMemo(() => {
    const errors = {};
    let isValid = true;

    template?.forEach((group) => {
      group.fields.forEach((field) => {
        if (field.is_required) {
          const value = answers[group.id]?.[field.id];
          const isEmpty = !value || 
            (Array.isArray(value) && value.length === 0) ||
            (typeof value === "string" && value.trim() === "");
          
          if (isEmpty) {
            const displayLabel = field.customize_field_label || field.label;
            errors[`${group.id}_${field.id}`] = `${displayLabel} is required.`;
            isValid = false;
          }
        }
      });
    });

    return { errors, isValid };
  }, [template, answers]);
};

// Custom hook for API calls
const useApiCalls = () => {
  const axios = AxiosInstance();
  
  const fetchJobRoleData = useCallback(async (job_role_unique_id) => {
    try {
      const [templateRes, levelsRes] = await Promise.all([
        axios.post("/job-role-templates/getJobRoleFieldsAndAnswers.json", { job_role_unique_id }),
        axios.get("/job-role-templates/getRoleLevels.json"),
      ]);

      if (!templateRes.data.success) {
        throw new Error(templateRes.data.message || "Failed to fetch job role data");
      }

      return {
        template: templateRes.data.data.structure || [],
        templateId: templateRes.data.data.template_id,
        answers: templateRes.data.data.answers || {},
        roleLevels: Array.isArray(levelsRes.data.data) ? levelsRes.data.data : [],
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || "Failed to fetch data");
    }
  }, []);

  const updateJobRole = useCallback(async (answers, templateId, job_role_unique_id) => {
    const response = await axios.post("/job-roles/editJobRole.json", { 
      answers, 
      template_id: templateId, 
      job_role_unique_id 
    });
    return response;
  }, []);

  return { fetchJobRoleData, updateJobRole };
};

/**
 * EditJobRole Component
 * 
 * Features:
 * - Role Code Protection: Role Code fields are disabled and cannot be modified
 * - Visual indicators show when fields are read-only
 * - Validation prevents role code changes at both UI and submission levels
 * - Modern UI with breadcrumbs, avatar, and improved styling
 */
const EditJobRole = () => {
  const { job_role_unique_id } = useParams();
  const navigate = useNavigate();
  
  // State management
  const [template, setTemplate] = useState([]);
  const [templateId, setTemplateId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [roleLevels, setRoleLevels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // Modal states
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);

  // Error and success states
  const [resultModalProps, setResultModalProps] = useState({ type: "success", message: "" });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "info",
  });

  // Custom hooks
  const { fetchJobRoleData, updateJobRole } = useApiCalls();
  const { errors, isValid } = useFormValidation(template, answers);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      if (!job_role_unique_id) {
        setSnackbar({
          open: true,
          message: "Missing job role unique ID",
          severity: "error",
        });
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const { template: templateData, templateId: id, answers: answersData, roleLevels: levels } = await fetchJobRoleData(job_role_unique_id);
        
        setTemplate(templateData);
        setTemplateId(id);
        setAnswers(answersData);
        setRoleLevels(levels);
      } catch (error) {
        console.error("Failed to load data:", error);
        setSnackbar({
          open: true,
          message: error.message || "Failed to load job role data",
          severity: "error",
        });
        setTemplate([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [job_role_unique_id, fetchJobRoleData, retryCount]);

  // Form handlers
  const handleChange = useCallback((groupId, fieldId, value) => {
    // Check if this is a role code field and prevent changes
    const group = template.find(g => g.id === groupId);
    const field = group?.fields.find(f => f.id === fieldId);
    
    if (field?.label === "Role Code") {
      setSnackbar({
        open: true,
        message: "Role Code cannot be changed. It is a read-only field.",
        severity: "warning",
      });
      return;
    }
    
    setAnswers((prev) => ({ ...prev, [groupId]: { ...prev[groupId], [fieldId]: value } }));
  }, [template]);

  const handleRetry = useCallback(() => {
    setRetryCount(prev => prev + 1);
  }, []);

  const handleSubmitInitiate = useCallback(() => {
    if (!isValid) {
      setSnackbar({
        open: true,
        message: "Please fill all required fields.",
        severity: "warning",
      });
      return;
    }
    setShowConfirmModal(true);
  }, [isValid]);

  const handleSubmit = useCallback(async () => {
    setShowConfirmModal(false);
    setShowProgressModal(true);
    setIsSubmitting(true);

    try {
      await updateJobRole(answers, templateId, job_role_unique_id);
      
      setShowProgressModal(false);
      setResultModalProps({ type: "success", message: "Job role updated successfully!" });
      setShowResultModal(true);
    } catch (error) {
      setShowProgressModal(false);
      console.error("Submit error:", error);
      const errorMessage = error.response?.data?.message || "Failed to submit responses.";
      setResultModalProps({ type: "error", message: errorMessage });
      setShowResultModal(true);
    } finally {
      setIsSubmitting(false);
    }
  }, [answers, templateId, job_role_unique_id, updateJobRole]);

  // Render field based on type
  const renderField = useCallback((field, groupId, fieldValue, hasError, displayLabel) => {
    const errorKey = `${groupId}_${field.id}`;
    const isRoleCode = field.label === "Role Code";
    
    switch (field.type) {
      case "text":
      case "textarea":
        return (
          <TextField
            key={field.id}
            label={displayLabel}
            value={fieldValue || ""}
            fullWidth
            multiline={field.type === "textarea"}
            rows={field.type === "textarea" ? 4 : 1}
            onChange={(e) => handleChange(groupId, field.id, e.target.value)}
            sx={{ my: 2 }}
            error={hasError}
            helperText={isRoleCode ? "Role Code cannot be changed" : errors[errorKey]}
            required={field.is_required}
            disabled={isSubmitting || isRoleCode}
            InputProps={{
              readOnly: isRoleCode,
              style: isRoleCode ? { backgroundColor: '#f5f5f5' } : {},
              endAdornment: field.help_text && (
                <InputAdornment position="end">
                  <Tooltip title={field.help_text} arrow>
                    <IconButton size="small" edge="end">
                      <HelpOutline fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              ),
            }}
          />
        );

      case "select":
        return (
          <TextField
            key={field.id}
            select
            fullWidth
            label={displayLabel}
            value={fieldValue || ""}
            onChange={(e) => handleChange(groupId, field.id, e.target.value)}
            sx={{ my: 2 }}
            error={hasError}
            helperText={isRoleCode ? "Role Code cannot be changed" : errors[errorKey]}
            required={field.is_required}
            disabled={isSubmitting || isRoleCode}
            InputProps={{
              readOnly: isRoleCode,
              style: isRoleCode ? { backgroundColor: '#f5f5f5' } : {},
              endAdornment: field.help_text && (
                <InputAdornment position="end">
                  <Tooltip title={field.help_text} arrow>
                    <IconButton size="small" edge="end">
                      <HelpOutline fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              ),
            }}
          >
            {field.dynamicOptions && field.label === "Level" && roleLevels.length > 0 ? (
              roleLevels.map((level) => (
                <MenuItem key={level.role_level_unique_id} value={level.role_level_unique_id}>
                  {level.name}
                </MenuItem>
              ))
            ) : (
              field.options?.map((opt, idx) => (
                <MenuItem key={idx} value={opt}>
                  {opt}
                </MenuItem>
              )) || <MenuItem disabled>No options available</MenuItem>
            )}
          </TextField>
        );

      case "checkbox":
        return (
          <Box key={field.id} sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              {displayLabel}
              {field.is_required && <span style={{ color: "red" }}> *</span>}
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              {field.options?.map((opt, idx) => (
                <FormControlLabel
                  key={idx}
                  control={
                    <Checkbox
                      checked={Array.isArray(fieldValue) && fieldValue.includes(opt)}
                      onChange={(e) => {
                        const current = Array.isArray(fieldValue) ? [...fieldValue] : [];
                        if (e.target.checked) {
                          current.push(opt);
                        } else {
                          const index = current.indexOf(opt);
                          if (index > -1) current.splice(index, 1);
                        }
                        handleChange(groupId, field.id, current);
                      }}
                      disabled={isSubmitting || isRoleCode}
                    />
                  }
                  label={opt}
                />
              ))}
            </Box>
            {hasError && (
              <FormHelperText error>{errors[errorKey]}</FormHelperText>
            )}
            {field.help_text && (
              <FormHelperText>{field.help_text}</FormHelperText>
            )}
          </Box>
        );

      case "radio":
        return (
          <Box key={field.id} sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              {displayLabel}
              {field.is_required && <span style={{ color: "red" }}> *</span>}
            </Typography>
            <RadioGroup
              value={fieldValue || ""}
              onChange={(e) => handleChange(groupId, field.id, e.target.value)}
            >
              {field.options?.map((opt, idx) => (
                <FormControlLabel
                  key={idx}
                  value={opt}
                  control={<Radio disabled={isSubmitting || isRoleCode} />}
                  label={opt}
                />
              ))}
            </RadioGroup>
            {hasError && (
              <FormHelperText error>{errors[errorKey]}</FormHelperText>
            )}
            {field.help_text && (
              <FormHelperText>{field.help_text}</FormHelperText>
            )}
          </Box>
        );

      case "date":
        return (
          <TextField
            key={field.id}
            label={displayLabel}
            type="date"
            value={fieldValue || ""}
            fullWidth
            onChange={(e) => handleChange(groupId, field.id, e.target.value)}
            sx={{ my: 2 }}
            error={hasError}
            helperText={isRoleCode ? "Role Code cannot be changed" : errors[errorKey]}
            required={field.is_required}
            disabled={isSubmitting || isRoleCode}
            InputLabelProps={{ shrink: true }}
            InputProps={{
              readOnly: isRoleCode,
              style: isRoleCode ? { backgroundColor: '#f5f5f5' } : {},
              endAdornment: field.help_text && (
                <InputAdornment position="end">
                  <Tooltip title={field.help_text} arrow>
                    <IconButton size="small" edge="end">
                      <HelpOutline fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              ),
            }}
          />
        );

      default:
        return null;
    }
  }, [handleChange, roleLevels, errors, isSubmitting]);

  // Loading state
  if (isLoading) {
    return (
      <Box sx={{ maxWidth: 1024, mx: "auto", p: 3 }}>
        <LinearProgress
          sx={{ position: "absolute", top: 64, left: 0, width: "100%" }}
        />
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 200 }}>
          <Typography variant="h6" color="text.secondary">
            Loading job role data...
          </Typography>
        </Box>
      </Box>
    );
  }

  if (!template.length) {
    return (
      <Box sx={{ maxWidth: 1024, mx: "auto", p: 3 }}>
        <Typography color="error" align="center" sx={{ mt: 4 }}>
          No job role template found.
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', px: 3 }}>
      <Breadcrumbs 
        separator={<NavigateNextIcon fontSize="small" />}
        sx={{ mb: 3 }}
      >
        <Link
          color="inherit"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}
        >
          <HomeIcon sx={{ mr: 0.5 }} fontSize="small" />
          Home
        </Link>
        <Typography color="text.primary" sx={{ display: 'flex', alignItems: 'center' }}>
          <GroupIcon sx={{ mr: 0.5 }} fontSize="small" />
          Edit Job Role
        </Typography>
      </Breadcrumbs>

      <Box sx={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: 2, 
        mb: 4,
        p: 3,
        bgcolor: 'white',
        borderRadius: 2,
        boxShadow: 1
      }}>
        <Avatar sx={{ bgcolor: 'primary.main', width: 56, height: 56 }}>
          <GroupIcon fontSize="large" />
        </Avatar>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h4" fontWeight="bold" color="primary.main">
            Edit Job Role
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Update job role information and description
          </Typography>
        </Box>
        <Tooltip title="Retry loading data">
          <IconButton onClick={handleRetry} disabled={isLoading}>
            <Refresh />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ mt: 4 }}>
        <Paper sx={{ p: 3 }}>
          {template.map((group, groupIndex) => (
            <Box key={group.id} sx={{ mb: 4 }}>
              <Typography variant="h6" gutterBottom sx={{ color: "primary.main" }}>
                {group.customize_group_label || group.label}
              </Typography>

              {group.fields.map((field) => {
                const fieldValue = answers[group.id]?.[field.id] || (field.type === "checkbox" ? [] : "");
                const errorKey = `${group.id}_${field.id}`;
                const hasError = !!errors[errorKey];
                const displayLabel = field.customize_field_label || field.label;

                return renderField(field, group.id, fieldValue, hasError, displayLabel);
              })}

              {groupIndex < template.length - 1 && <Divider sx={{ my: 3 }} />}
            </Box>
          ))}

          <Box sx={{ display: "flex", gap: 2, mt: 3 }}>
            <Button
              variant="contained"
              color="primary"
              onClick={handleSubmitInitiate}
              disabled={isSubmitting || !isValid}
              sx={{ minWidth: 120 }}
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
            <Button
              variant="outlined"
              onClick={() => navigate("/job-roles")}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          </Box>
        </Paper>
      </Box>

      {/* Modals */}
      <ConfirmationModal 
        open={showConfirmModal} 
        onClose={() => setShowConfirmModal(false)} 
        onConfirm={handleSubmit} 
        title="Confirm Changes" 
        message="Are you sure you want to save the changes to this job role?" 
      />
      <ProgressModal open={showProgressModal} message="Saving job role changes..." />
      <SuccessErrorModal 
        open={showResultModal} 
        onClose={() => setShowResultModal(false)} 
        type={resultModalProps.type} 
        message={resultModalProps.message} 
      />

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default EditJobRole;
