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
import AssessmentIcon from "@mui/icons-material/Assessment";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import { AxiosInstance } from "../utils/AxiosInstance";
import ConfirmationModal from "./ConfirmationModal";
import ProgressModal from "./ProgressModal";
import SuccessErrorModal from "./SuccessErrorModal";

// Form validation function (called only on submit attempt)
const validateForm = (template, answers) => {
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
};

// Custom hook for API calls
const useApiCalls = () => {
  const axios = AxiosInstance();
  
  const fetchTemplate = useCallback(async () => {
    try {
      const templateRes = await axios.get("/scorecards/getScorecardTemplate.json");
      
      console.log("🔍 DEBUG: Template API Response:", templateRes.data);
      console.log("🔍 DEBUG: Template Structure:", templateRes.data.structure);
      console.log("🔍 DEBUG: Template Structure.structure:", templateRes.data.structure?.structure);
      
      const result = {
        template: templateRes.data.structure?.structure || [],
        templateId: templateRes.data.structure?.template_id,
        hasTemplate: !!(templateRes.data.structure?.structure && templateRes.data.structure.structure.length > 0),
      };
      
      console.log("🔍 DEBUG: Processed template result:", result);
      
      return result;
    } catch (error) {
      console.log("🔍 DEBUG: Template fetch error:", error);
      throw new Error(error.response?.data?.message || "Failed to fetch template");
    }
  }, []);

  const submitScorecard = useCallback(async (answers, templateId, scorecardUniqueId) => {
    console.log("🔍 DEBUG: Submitting scorecard with data:");
    console.log("🔍 DEBUG: answers:", answers);
    console.log("🔍 DEBUG: templateId:", templateId);
    console.log("🔍 DEBUG: scorecardUniqueId:", scorecardUniqueId);
    
    const payload = {
      answers,
      template_id: templateId,
      scorecardUniqueId,
    };
    console.log("🔍 DEBUG: Full payload:", payload);
    
    const response = await axios.post("/scorecards/addScorecard.json", payload);
    
    console.log("🔍 DEBUG: Backend response:", response.data);
    
    return response;
  }, []);

  return { fetchTemplate, submitScorecard };
};

const AddScorecard = () => {
  const navigate = useNavigate();
  
  // State management
  const [template, setTemplate] = useState([]);
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [templateId, setTemplateId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showNoTemplateModal, setShowNoTemplateModal] = useState(false);
  const [resultModalProps, setResultModalProps] = useState({
    type: "success",
    message: "",
  });
  const [scorecardUniqueId, setScorecardUniqueId] = useState(generateUniqueId());

  function generateUniqueId() {
    const datePart = new Date()
      .toISOString()
      .split('T')[0]
      .replace(/-/g, ''); // 'YYYYMMDD'
    const randomPart = Math.random().toString(36).substring(2, 10); // 8-char lowercase
    return `scid-${datePart}-${randomPart}`;
  }

  // Initialize answers structure based on template
  const initializeAnswers = (templateStructure) => {
    const initialAnswers = {};
    
    templateStructure.forEach((group) => {
      initialAnswers[group.id] = {};
      
      // Initialize main group fields
      group.fields.forEach((field) => {
        initialAnswers[group.id][field.id] = field.type === "checkbox" ? false : "";
      });
    });
    
    return initialAnswers;
  };

  // API calls hook
  const { fetchTemplate, submitScorecard } = useApiCalls();



  // Fetch template on component mount
  useEffect(() => {
    const loadTemplate = async () => {
      setIsLoading(true);
      try {
        const { template: templateData, templateId: id, hasTemplate } = await fetchTemplate();
        setTemplate(templateData);
        setTemplateId(id);
        
        if (hasTemplate) {
          const initialAnswers = initializeAnswers(templateData);
          setAnswers(initialAnswers);
        } else {
          setShowNoTemplateModal(true);
        }
      } catch (error) {
        console.error("Failed to load template:", error);
        setTemplate([]);
        setShowNoTemplateModal(true);
      } finally {
        setIsLoading(false);
      }
    };

    loadTemplate();
  }, [fetchTemplate]);

  // Handle form field changes
  const handleChange = useCallback((groupId, fieldId, value) => {
    setAnswers(prev => ({
      ...prev,
      [groupId]: {
        ...prev[groupId],
        [fieldId]: value
      }
    }));
  }, []);

  // Handle form submission initiation
  const handleSubmitInitiate = useCallback(() => {
    const { errors: validationErrors, isValid } = validateForm(template, answers);
    
    if (!isValid) {
      setErrors(validationErrors);
      setResultModalProps({
        type: "error",
        message: "Please fill all required fields and correct any errors.",
      });
      setShowResultModal(true);
      return;
    }
    setShowConfirmModal(true);
  }, [template, answers]);

  // Handle form submission
  const handleSubmit = useCallback(async () => {
    setShowConfirmModal(false);
    setShowProgressModal(true);
    setIsSubmitting(true);

    console.log("🔍 DEBUG: Form submission started");
    console.log("🔍 DEBUG: Current answers state:", answers);
    console.log("🔍 DEBUG: Template ID:", templateId);
    console.log("🔍 DEBUG: Scorecard Unique ID:", scorecardUniqueId);

    try {
      const response = await submitScorecard(answers, templateId, scorecardUniqueId);
      
      if (response.data.success) {
        setResultModalProps({
          type: "success",
          message: response.data.message || "Scorecard created successfully!",
        });
        setShowResultModal(true);
        
        // Reset form
        setAnswers({});
        
        // Redirect to scorecards page after a short delay
        setTimeout(() => {
          navigate("/scorecards");
        }, 1500);
      } else {
        throw new Error(response.data.message || "Failed to create scorecard");
      }
    } catch (error) {
      console.error("Submit error:", error);
      const errorMessage = error.response?.data?.message || "Failed to create scorecard.";
      setResultModalProps({
        type: "error",
        message: errorMessage,
      });
      setShowResultModal(true);
    } finally {
      setShowProgressModal(false);
      setIsSubmitting(false);
    }
  }, [answers, templateId, scorecardUniqueId, submitScorecard]);

  const handleSetupTemplate = useCallback(() => {
    window.location.href = "/settings/scorecard-template";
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
            sx={{ mb: 2 }}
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
            sx={{ mb: 2 }}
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
            {field.options?.map((opt, idx) => (
              <MenuItem key={idx} value={opt}>
                {opt}
              </MenuItem>
            )) || (
              <MenuItem disabled>No options available</MenuItem>
            )}
          </TextField>
        );

      case "number":
        return (
          <TextField
            key={field.id}
            label={displayLabel}
            type="number"
            value={fieldValue || ""}
            fullWidth
            onChange={(e) => handleChange(groupId, field.id, e.target.value)}
            sx={{ mb: 2 }}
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

      case "date":
        return (
          <LocalizationProvider key={field.id} dateAdapter={AdapterDayjs}>
            <DatePicker
              label={displayLabel}
              value={fieldValue ? dayjs(fieldValue) : null}
              onChange={(newValue) =>
                handleChange(
                  groupId,
                  field.id,
                  newValue ? newValue.format("YYYY-MM-DD") : ""
                )
              }
              sx={{ mb: 2, width: "100%" }}
              slotProps={{
                textField: {
                  error: hasError,
                  helperText: errors[errorKey],
                  required: field.is_required,
                  disabled: isSubmitting,
                },
              }}
            />
          </LocalizationProvider>
        );

      case "checkbox":
        return (
          <FormControlLabel
            key={field.id}
            control={
              <Checkbox
                checked={fieldValue || false}
                onChange={(e) => handleChange(groupId, field.id, e.target.checked)}
                disabled={isSubmitting}
              />
            }
            label={displayLabel}
            sx={{ mb: 2 }}
          />
        );

      case "radio":
        return (
          <Box key={field.id} sx={{ mb: 2 }}>
            <Typography>
              {displayLabel}{" "}
              {field.is_required && <span style={{ color: "red" }}>*</span>}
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
              <Typography color="error" variant="caption">
                {errors[errorKey]}
              </Typography>
            )}
          </Box>
        );

      default:
        return null;
    }
  }, [handleChange, errors, isSubmitting]);

  if (isLoading) {
    return (
      <Box sx={{ maxWidth: 1024, mx: "auto", p: 3 }}>
        <LinearProgress
          sx={{ position: "absolute", top: 64, left: 0, width: "100%" }}
        />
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
        <Link
          color="inherit"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate('/scorecards');
          }}
          sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}
        >
          <AssessmentIcon sx={{ mr: 0.5 }} fontSize="small" />
          Scorecards
        </Link>
        <Typography color="text.primary" sx={{ display: 'flex', alignItems: 'center' }}>
          <AssessmentIcon sx={{ mr: 0.5 }} fontSize="small" />
          Add Scorecard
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
          <AssessmentIcon fontSize="large" />
        </Avatar>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h4" fontWeight="bold" color="primary.main">
            Add Scorecard
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Create a new performance scorecard with strategic objectives
          </Typography>
        </Box>
        <IconButton
          onClick={() => navigate("/scorecards")}
          aria-label="Go back"
        >
          <ArrowBackIcon />
        </IconButton>
      </Box>

      <Box sx={{ mt: 4 }}>
        {template && template.length > 0 ? (
          <Paper sx={{ p: 3 }}>
            {template.map((group, groupIndex) => (
              <Box key={group.id} sx={{ mb: 4 }}>
                <Typography variant="h6" gutterBottom>
                  {group.customize_group_label || group.label}
                </Typography>

                {group.fields.map((field) => {
                  const fieldValue = answers[group.id]?.[field.id];
                  const displayLabel = field.customize_field_label || field.label;
                  const errorKey = `${group.id}_${field.id}`;
                  const hasError = !!errors[errorKey];

                  return renderField(field, group.id, fieldValue, hasError, displayLabel);
                })}

                {groupIndex < template.length - 1 && <Divider sx={{ my: 3 }} />}
              </Box>
            ))}

            <Button
              variant="contained"
              color="primary"
              onClick={handleSubmitInitiate}
              disabled={isSubmitting}
              sx={{ mt: 2 }}
            >
              {isSubmitting ? "Creating..." : "Create Scorecard"}
            </Button>
          </Paper>
        ) : null}
      </Box>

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
              No Scorecard Template Found
            </Typography>
            <Typography sx={{ mb: 3 }}>
              You need to set up a scorecard template before adding a scorecard.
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
        message="Are you sure you want to create this scorecard?"
      />

      <ProgressModal
        open={showProgressModal}
        message="Creating scorecard..."
      />

      <SuccessErrorModal
        open={showResultModal}
        onClose={() => setShowResultModal(false)}
        type={resultModalProps.type}
        message={resultModalProps.message}
      />
    </Box>
  );
};

export default AddScorecard;
