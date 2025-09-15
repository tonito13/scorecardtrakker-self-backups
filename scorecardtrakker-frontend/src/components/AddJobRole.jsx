import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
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
  
  const fetchTemplateAndLevels = useCallback(async () => {
    try {
      const [templateRes, levelsRes] = await Promise.all([
        axios.get("/job-role-templates/getJobRoleFields.json"),
        axios.get("/job-role-templates/getRoleLevels.json"),
      ]);

      return {
        template: templateRes.data.structure?.structure || [],
        templateId: templateRes.data.structure?.template_id,
        roleLevels: Array.isArray(levelsRes.data.data) ? levelsRes.data.data : [],
        hasTemplate: !!(templateRes.data.structure?.structure && templateRes.data.structure.structure.length > 0),
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || "Failed to fetch data");
    }
  }, []);

  const submitJobRole = useCallback(async (answers, templateId) => {
    const response = await axios.post("/job-roles/addJobRole.json", {
      answers,
      template_id: templateId,
    });
    return response;
  }, []);

  return { fetchTemplateAndLevels, submitJobRole };
};

const AddJobRole = () => {
  const navigate = useNavigate();
  // State management
  const [template, setTemplate] = useState([]);
  const [answers, setAnswers] = useState({});
  const [templateId, setTemplateId] = useState(null);
  const [roleLevels, setRoleLevels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // Modal states
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showNoTemplateModal, setShowNoTemplateModal] = useState(false);

  // Error and success states
  const [resultModalProps, setResultModalProps] = useState({
    type: "success",
    message: "",
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "info",
  });

  // Custom hooks
  const { fetchTemplateAndLevels, submitJobRole } = useApiCalls();
  const { errors, isValid } = useFormValidation(template, answers);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const { template: templateData, templateId: id, roleLevels: levels, hasTemplate } = await fetchTemplateAndLevels();
        
        setTemplate(templateData);
        setTemplateId(id);
        setRoleLevels(levels);
        
        if (!hasTemplate) {
          setShowNoTemplateModal(true);
        }
      } catch (error) {
        console.error("Failed to load data:", error);
        setSnackbar({
          open: true,
          message: error.message || "Failed to load template or role levels.",
          severity: "error",
        });
        setShowNoTemplateModal(true);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [fetchTemplateAndLevels, retryCount]);

  // Form handlers
  const handleChange = useCallback((groupId, fieldId, value) => {
    setAnswers((prev) => ({
      ...prev,
      [groupId]: {
        ...prev[groupId],
        [fieldId]: value,
      },
    }));
  }, []);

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
      await submitJobRole(answers, templateId);
      
      setShowProgressModal(false);
      setResultModalProps({
        type: "success",
        message: "Job role saved successfully!",
      });
      setShowResultModal(true);
      
      // Reset form
      setAnswers({});
    } catch (error) {
      setShowProgressModal(false);
      console.error("Submit error:", error);
      const errorMessage = error.response?.data?.message || "Failed to submit responses.";
      setResultModalProps({
        type: "error",
        message: errorMessage,
      });
      setShowResultModal(true);
    } finally {
      setIsSubmitting(false);
    }
  }, [answers, templateId, submitJobRole]);

  const handleSetupTemplate = useCallback(() => {
    window.location.href = "/settings/job-roles";
  }, []);

  // Render field based on type
  const renderField = useCallback((field, groupId, fieldValue, hasError, displayLabel) => {
    const errorKey = `${groupId}_${field.id}`;
    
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
            helperText={errors[errorKey]}
            required={field.is_required}
            disabled={isSubmitting}
            InputProps={{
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
            helperText={errors[errorKey]}
            required={field.is_required}
            disabled={isSubmitting}
            InputProps={{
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
            {field.dynamicOptions && field.label === "Level" ? (
              roleLevels.length > 0 ? (
                roleLevels.map((level) => (
                  <MenuItem key={level.role_level_unique_id} value={level.role_level_unique_id}>
                    {level.name}
                  </MenuItem>
                ))
              ) : (
                <MenuItem disabled>No levels available</MenuItem>
              )
            ) : (
              field.options?.map((opt, idx) => (
                <MenuItem key={idx} value={opt}>
                  {opt}
                </MenuItem>
              )) || (
                <MenuItem disabled>No options available</MenuItem>
              )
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
                      disabled={isSubmitting}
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
                  control={<Radio disabled={isSubmitting} />}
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
            helperText={errors[errorKey]}
            required={field.is_required}
            disabled={isSubmitting}
            InputLabelProps={{ shrink: true }}
            InputProps={{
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
            Loading job role template...
          </Typography>
        </Box>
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
          Add Job Role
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
            Add Job Role
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Create a new job role with detailed description and requirements
          </Typography>
        </Box>
        <Tooltip title="Retry loading data">
          <IconButton onClick={handleRetry} disabled={isLoading}>
            <Refresh />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ mt: 4 }}>

      {template && template.length > 0 ? (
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
              {isSubmitting ? "Submitting..." : "Submit"}
            </Button>
            <Button
              variant="outlined"
              onClick={() => setAnswers({})}
              disabled={isSubmitting}
            >
              Reset Form
            </Button>
          </Box>
        </Paper>
      ) : null}
      </Box>

      {/* Modals */}
      <Modal
        open={showNoTemplateModal}
        onClose={() => setShowNoTemplateModal(false)}
        closeAfterTransition
      >
        <Fade in={showNoTemplateModal}>
          <Box
            sx={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: { xs: "90%", sm: 400 },
              bgcolor: "background.paper",
              boxShadow: 24,
              p: 4,
              borderRadius: 2,
            }}
          >
            <Typography variant="h6" gutterBottom>
              No Job Role Template Found
            </Typography>
            <Typography sx={{ mb: 3 }}>
              You need to set up a job role template before adding a job role.
            </Typography>
            <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
              <Button
                variant="outlined"
                onClick={() => setShowNoTemplateModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                color="primary"
                onClick={handleSetupTemplate}
              >
                Setup Template
              </Button>
            </Box>
          </Box>
        </Fade>
      </Modal>

      <ConfirmationModal
        open={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={handleSubmit}
        title="Confirm Submission"
        message="Are you sure you want to submit the job role information?"
      />

      <ProgressModal
        open={showProgressModal}
        message="Submitting job role information..."
      />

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

export default AddJobRole;
