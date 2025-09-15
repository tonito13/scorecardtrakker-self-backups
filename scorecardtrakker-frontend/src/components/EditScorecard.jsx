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
  LinearProgress,
  Modal,
  Fade,
  CircularProgress,
  InputAdornment,
  IconButton,
  Alert,
  Snackbar,
  FormHelperText,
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
import { useNavigate, useParams, useLocation } from "react-router-dom";

// Custom hook for form validation
const useFormValidation = (template, answers, validationAttempted) => {
  return useMemo(() => {
    const errors = {};
    let isValid = true;

    template?.forEach((group) => {
      group.fields.forEach((field) => {
        const key = field.id;
        const value = answers[group.id]?.[key];
        const displayLabel = field.customize_field_label || field.label;
        const errorKey = `${group.id}_${key}`;

        if (field.is_required && field.type !== "file" && validationAttempted) {
          if (
            !value ||
            (typeof value === "string" && value.trim() === "") ||
            (field.type === "date" && !dayjs(value).isValid())
          ) {
            errors[errorKey] = `${displayLabel} is required.`;
            isValid = false;
          }
        }

        if (!value || (typeof value === "string" && value.trim() === "")) {
          return;
        }

        if (field.type === "text" || field.type === "textarea") {
          const maxLength = field.type === "textarea" ? 1000 : 255;
          if (value.length > maxLength) {
            errors[errorKey] = `${displayLabel} must be at most ${maxLength} characters.`;
            isValid = false;
          }
        }

        if (field.type === "number") {
          const numValue = parseFloat(value);
          if (isNaN(numValue)) {
            errors[errorKey] = `${displayLabel} must be a valid number.`;
            isValid = false;
          }
          if (field.min !== undefined && numValue < field.min) {
            errors[errorKey] = `${displayLabel} must be at least ${field.min}.`;
            isValid = false;
          }
          if (field.max !== undefined && numValue > field.max) {
            errors[errorKey] = `${displayLabel} must be at most ${field.max}.`;
            isValid = false;
          }
        }

        if (field.type === "date" && value && dayjs(value).isValid()) {
          if (displayLabel.toLowerCase().includes("deadline")) {
            const today = dayjs();
            if (dayjs(value).isBefore(today)) {
              errors[errorKey] = "Deadline cannot be in the past.";
              isValid = false;
            }
          }
        }

        if ((field.type === "select" || field.type === "radio") && value) {
          if (
            field.options &&
            !field.dynamicOptions &&
            !field.options.includes(value)
          ) {
            errors[errorKey] = `Please select a valid option for ${displayLabel}.`;
            isValid = false;
          }
        }
      });

      if (group.subGroups) {
        group.subGroups.forEach((subGroup, subGroupIndex) => {
          subGroup.fields.forEach((field) => {
            const key = `${field.id}_${subGroupIndex}`;
            const value = answers[group.id]?.[key];
            const displayLabel = field.customize_field_label || field.label;
            const errorKey = `${group.id}_${key}`;

            if (field.is_required && field.type !== "file" && validationAttempted) {
              if (
                !value ||
                (typeof value === "string" && value.trim() === "") ||
                (field.type === "date" && !dayjs(value).isValid())
              ) {
                errors[errorKey] = `${displayLabel} is required.`;
                isValid = false;
              }
            }

            if (!value || (typeof value === "string" && value.trim() === "")) {
              return;
            }

            if (field.type === "text" || field.type === "textarea") {
              const maxLength = field.type === "textarea" ? 1000 : 255;
              if (value.length > maxLength) {
                errors[errorKey] = `${displayLabel} must be at most ${maxLength} characters.`;
                isValid = false;
              }
            }

            if (field.type === "number") {
              const numValue = parseFloat(value);
              if (isNaN(numValue)) {
                errors[errorKey] = `${displayLabel} must be a valid number.`;
                isValid = false;
              }
              if (field.min !== undefined && numValue < field.min) {
                errors[errorKey] = `${displayLabel} must be at least ${field.min}.`;
                isValid = false;
              }
              if (field.max !== undefined && numValue > field.max) {
                errors[errorKey] = `${displayLabel} must be at most ${field.max}.`;
                isValid = false;
              }
            }
          });
        });
      }
    });

    return { errors, isValid };
  }, [template, answers, validationAttempted]);
};

// Custom hook for API calls
const useApiCalls = () => {
  const axios = AxiosInstance();
  
  const fetchTemplate = useCallback(async () => {
    try {
      const res = await axios.get("/scorecards/getScorecardTemplate.json");
      const templateData = res.data.structure;
      return {
        template: templateData.structure || [],
        templateId: templateData.template_id,
        hasTemplate: !!(templateData.structure && templateData.structure.length > 0),
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || "Failed to load template");
    }
  }, []);

  const fetchScorecardData = useCallback(async (scorecard_unique_id) => {
    try {
      console.log("🔍 DEBUG: fetchScorecardData called with:", scorecard_unique_id);
      
      const res = await axios.post("/scorecards/getScorecardData.json", {
        scorecard_unique_id,
      });
      
      console.log("🔍 DEBUG: fetchScorecardData response:", res.data);
      
      if (!res.data.success) {
        throw new Error(res.data.message || "Failed to fetch scorecard data");
      }
      
      const answers = res.data.data.answers || {};
      console.log("🔍 DEBUG: fetchScorecardData returning answers:", answers);
      
      return { answers };
    } catch (error) {
      console.error("🔍 DEBUG: fetchScorecardData error:", error);
      throw new Error(error.response?.data?.message || "Failed to fetch scorecard data");
    }
  }, []);

  const updateScorecard = useCallback(async (answers, templateId, scorecard_unique_id) => {
    const answersData = {};
    Object.entries(answers).forEach(([groupId, fields]) => {
      answersData[groupId] = {};
      Object.entries(fields).forEach(([fieldKey, value]) => {
        answersData[groupId][fieldKey] = value instanceof File ? null : value;
      });
    });

    const formData = new FormData();
    formData.append("template_id", templateId);
    formData.append("scorecard_unique_id", scorecard_unique_id);
    formData.append("answers", JSON.stringify(answersData));

    console.log('🔍 DEBUG: EditScorecard - Sending update data', {
      template_id: templateId,
      scorecard_unique_id: scorecard_unique_id,
      answers: answersData,
      answers_json: JSON.stringify(answersData)
    });

    const scorecardResponse = await axios.post("/scorecards/updateScorecard.json", formData);
    if (!scorecardResponse.data.success) {
      throw new Error(scorecardResponse.data.message || "Failed to update scorecard data.");
    }

    return scorecardResponse.data.answer_id;
  }, []);

  return { 
    fetchTemplate, 
    fetchScorecardData, 
    updateScorecard
  };
};

const EditScorecard = () => {
  const navigate = useNavigate();
  const { scorecard_unique_id } = useParams();
  const location = useLocation();
  
  // State management
  const [template, setTemplate] = useState(null);
  const [answers, setAnswers] = useState({});
  const [templateId, setTemplateId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [validationAttempted, setValidationAttempted] = useState(false);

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
  const { 
    fetchTemplate, 
    fetchScorecardData, 
    updateScorecard
  } = useApiCalls();
  const { errors, isValid } = useFormValidation(template, answers, validationAttempted);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      console.log("🔍 DEBUG: loadData called with scorecard_unique_id:", scorecard_unique_id);
      setIsLoading(true);
      try {
        const [
          templateData,
          scorecardData
        ] = await Promise.all([
          fetchTemplate(),
          fetchScorecardData(scorecard_unique_id),
        ]);

        console.log("🔍 DEBUG: loadData - templateData:", templateData);
        console.log("🔍 DEBUG: loadData - scorecardData:", scorecardData);

        setTemplate(templateData.template);
        setTemplateId(templateData.templateId);
        setAnswers(scorecardData.answers);

        console.log("🔍 DEBUG: loadData - setAnswers called with:", scorecardData.answers);

        if (!templateData.hasTemplate) {
          setShowNoTemplateModal(true);
        }
      } catch (error) {
        console.error("🔍 DEBUG: loadData failed:", error);
        setSnackbar({
          open: true,
          message: error.message || "Failed to load data. Please try again.",
          severity: "error",
        });
        setShowNoTemplateModal(true);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [scorecard_unique_id, fetchTemplate, fetchScorecardData, retryCount]);

  // Form handlers
  const handleChange = useCallback((groupId, fieldId, value, subGroupIndex = null) => {
    const key = subGroupIndex !== null ? `${fieldId}_${subGroupIndex}` : fieldId;
    
    setAnswers((prev) => {
      const updatedGroup = { ...prev[groupId], [key]: value };
      return {
        ...prev,
        [groupId]: updatedGroup,
      };
    });
  }, []);

  const handleRetry = useCallback(() => {
    setRetryCount(prev => prev + 1);
  }, []);

  // Validation function that always runs validation
  const validateForm = useCallback(() => {
    const errors = {};
    let isValid = true;

    template?.forEach((group) => {
      group.fields.forEach((field) => {
        const key = field.id;
        const value = answers[group.id]?.[key];
        const displayLabel = field.customize_field_label || field.label;
        const errorKey = `${group.id}_${key}`;

        if (field.is_required && field.type !== "file") {
          if (
            !value ||
            (typeof value === "string" && value.trim() === "") ||
            (field.type === "date" && !dayjs(value).isValid())
          ) {
            errors[errorKey] = `${displayLabel} is required.`;
            isValid = false;
          }
        }

        if (!value || (typeof value === "string" && value.trim() === "")) {
          return;
        }

        if (field.type === "text" || field.type === "textarea") {
          const maxLength = field.type === "textarea" ? 1000 : 255;
          if (value.length > maxLength) {
            errors[errorKey] = `${displayLabel} must be at most ${maxLength} characters.`;
            isValid = false;
          }
        }

        if (field.type === "number") {
          const numValue = parseFloat(value);
          if (isNaN(numValue)) {
            errors[errorKey] = `${displayLabel} must be a valid number.`;
            isValid = false;
          }
          if (field.min !== undefined && numValue < field.min) {
            errors[errorKey] = `${displayLabel} must be at least ${field.min}.`;
            isValid = false;
          }
          if (field.max !== undefined && numValue > field.max) {
            errors[errorKey] = `${displayLabel} must be at most ${field.max}.`;
            isValid = false;
          }
        }

        if (field.type === "date" && value && dayjs(value).isValid()) {
          if (displayLabel.toLowerCase().includes("deadline")) {
            const today = dayjs();
            if (dayjs(value).isBefore(today)) {
              errors[errorKey] = "Deadline cannot be in the past.";
              isValid = false;
            }
          }
        }

        if ((field.type === "select" || field.type === "radio") && value) {
          if (
            field.options &&
            !field.dynamicOptions &&
            !field.options.includes(value)
          ) {
            errors[errorKey] = `Please select a valid option for ${displayLabel}.`;
            isValid = false;
          }
        }
      });

      if (group.subGroups) {
        group.subGroups.forEach((subGroup, subGroupIndex) => {
          subGroup.fields.forEach((field) => {
            const key = `${field.id}_${subGroupIndex}`;
            const value = answers[group.id]?.[key];
            const displayLabel = field.customize_field_label || field.label;
            const errorKey = `${group.id}_${key}`;

            if (field.is_required && field.type !== "file") {
              if (
                !value ||
                (typeof value === "string" && value.trim() === "") ||
                (field.type === "date" && !dayjs(value).isValid())
              ) {
                errors[errorKey] = `${displayLabel} is required.`;
                isValid = false;
              }
            }

            if (!value || (typeof value === "string" && value.trim() === "")) {
              return;
            }

            if (field.type === "text" || field.type === "textarea") {
              const maxLength = field.type === "textarea" ? 1000 : 255;
              if (value.length > maxLength) {
                errors[errorKey] = `${displayLabel} must be at most ${maxLength} characters.`;
                isValid = false;
              }
            }

            if (field.type === "number") {
              const numValue = parseFloat(value);
              if (isNaN(numValue)) {
                errors[errorKey] = `${displayLabel} must be a valid number.`;
                isValid = false;
              }
              if (field.min !== undefined && numValue < field.min) {
                errors[errorKey] = `${displayLabel} must be at least ${field.min}.`;
                isValid = false;
              }
              if (field.max !== undefined && numValue > field.max) {
                errors[errorKey] = `${displayLabel} must be at most ${field.max}.`;
                isValid = false;
              }
            }
          });
        });
      }
    });

    return { errors, isValid };
  }, [template, answers]);

  const handleSubmitInitiate = useCallback(() => {
    setValidationAttempted(true);
    
    const { isValid: formIsValid } = validateForm();
    
    if (!formIsValid) {
      setSnackbar({
        open: true,
        message: "Please fill all required fields and correct any errors.",
        severity: "warning",
      });
      return;
    }
    setShowConfirmModal(true);
  }, [validateForm]);

  const handleSubmit = useCallback(async () => {
    setShowConfirmModal(false);
    setShowProgressModal(true);
    setIsSubmitting(true);

    try {
      const answerId = await updateScorecard(answers, templateId, scorecard_unique_id);

      setShowProgressModal(false);
      setResultModalProps({
        type: "success",
        message: "Scorecard updated successfully!",
      });
      setShowResultModal(true);
    } catch (error) {
      setShowProgressModal(false);
      console.error("Submit error:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to update scorecard. Please try again.";
      setResultModalProps({
        type: "error",
        message: errorMessage,
      });
      setShowResultModal(true);
    } finally {
      setIsSubmitting(false);
    }
  }, [answers, templateId, scorecard_unique_id, updateScorecard]);

  const handleSetupTemplate = useCallback(() => {
    navigate("/settings/scorecard-template");
  }, [navigate]);

  // Render field based on type
  const renderField = useCallback((field, group, subGroupIndex = null) => {
    const key = subGroupIndex !== null ? `${field.id}_${subGroupIndex}` : field.id;
    const fieldValue = answers[group.id]?.[key] || (field.type === "checkbox" ? false : "");
    const errorKey = `${group.id}_${key}`;
    const hasError = !!errors[errorKey];
    const displayLabel = field.customize_field_label || field.label;

    // Debug logging for field values
    if (field.label === "Code" || field.label === "Measures") {
      console.log(`🔍 DEBUG: renderField - ${field.label}:`, {
        groupId: group.id,
        fieldId: field.id,
        key,
        fieldValue,
        answers: answers[group.id],
        allAnswers: answers
      });
    }

    switch (field.type) {
      case "text":
      case "textarea":
        return (
          <TextField
            key={field.id}
            label={displayLabel}
            value={fieldValue}
            fullWidth
            multiline={field.type === "textarea"}
            rows={field.type === "textarea" ? 4 : 1}
            onChange={(e) =>
              handleChange(group.id, field.id, e.target.value, subGroupIndex)
            }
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

      case "number":
        return (
          <TextField
            key={field.id}
            label={displayLabel}
            value={fieldValue}
            fullWidth
            type="number"
            onChange={(e) =>
              handleChange(group.id, field.id, e.target.value, subGroupIndex)
            }
            sx={{ mb: 2 }}
            error={hasError}
            helperText={errors[errorKey]}
            required={field.is_required}
            disabled={isSubmitting}
            inputProps={{
              min: field.min,
              max: field.max,
              step: field.step || 1
            }}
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
            value={fieldValue}
            onChange={(e) =>
              handleChange(group.id, field.id, e.target.value, subGroupIndex)
            }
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
            {field.options.map((opt, idx) => (
              <MenuItem key={idx} value={opt}>
                {opt}
              </MenuItem>
            ))}
          </TextField>
        );

      case "checkbox":
        return (
          <FormControlLabel
            key={field.id}
            control={
              <Checkbox
                checked={fieldValue}
                onChange={(e) =>
                  handleChange(
                    group.id,
                    field.id,
                    e.target.checked,
                    subGroupIndex
                  )
                }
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
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              {displayLabel}
              {field.is_required && <span style={{ color: "red" }}> *</span>}
            </Typography>
            <RadioGroup
              value={fieldValue}
              onChange={(e) =>
                handleChange(group.id, field.id, e.target.value, subGroupIndex)
              }
            >
              {field.options.map((opt, idx) => (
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
          <LocalizationProvider key={field.id} dateAdapter={AdapterDayjs}>
            <DatePicker
              label={displayLabel}
              value={fieldValue ? dayjs(fieldValue) : null}
              onChange={(newValue) =>
                handleChange(
                  group.id,
                  field.id,
                  newValue ? newValue.format("YYYY-MM-DD") : "",
                  subGroupIndex
                )
              }
              sx={{ mb: 2, width: "100%" }}
              disabled={isSubmitting}
              slotProps={{
                textField: {
                  error: hasError,
                  helperText: errors[errorKey],
                  required: field.is_required,
                  InputProps: {
                    endAdornment: field.help_text && (
                      <InputAdornment position="end">
                        <Tooltip title={field.help_text} arrow>
                          <IconButton size="small" edge="end">
                            <HelpOutline fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </InputAdornment>
                    ),
                  },
                },
              }}
            />
          </LocalizationProvider>
        );

      default:
        return null;
    }
  }, [answers, errors, handleChange, isSubmitting]);

  // Loading state
  if (isLoading) {
    return (
      <Box sx={{ maxWidth: 1024, mx: "auto", p: 3 }}>
        <LinearProgress
          sx={{ position: "absolute", top: 64, left: 0, width: "100%" }}
        />
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 200 }}>
          <Typography variant="h6" color="text.secondary">
            Loading scorecard data...
          </Typography>
        </Box>
      </Box>
    );
  }

  // Determine breadcrumb path based on navigation state
  const isFromMyTeamScorecards = location.state?.from === 'my-team-scorecards';
  const isFromHierarchy = location.state?.from === 'hierarchy';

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
        {isFromMyTeamScorecards ? (
          <Link
            color="inherit"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              navigate('/my-scorecards');
            }}
            sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}
          >
            <AssessmentIcon sx={{ mr: 0.5 }} fontSize="small" />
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
            sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}
          >
            <AssessmentIcon sx={{ mr: 0.5 }} fontSize="small" />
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
            sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}
          >
            <AssessmentIcon sx={{ mr: 0.5 }} fontSize="small" />
            Scorecards
          </Link>
        )}
        <Typography color="text.primary" sx={{ display: 'flex', alignItems: 'center' }}>
          <AssessmentIcon sx={{ mr: 0.5 }} fontSize="small" />
          Edit Scorecard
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
            Edit Scorecard
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Update scorecard information and details
          </Typography>
        </Box>
        <Tooltip title="Retry loading data">
          <IconButton onClick={handleRetry} disabled={isLoading}>
            <Refresh />
          </IconButton>
        </Tooltip>
        <IconButton
          onClick={() => {
            if (isFromMyTeamScorecards) {
              navigate("/my-scorecards");
            } else if (isFromHierarchy) {
              navigate("/scorecards/hierarchy");
            } else {
              navigate("/scorecards");
            }
          }}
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
                <Typography variant="h6" gutterBottom sx={{ color: "primary.main" }}>
                  {group.customize_group_label || group.label}
                </Typography>

                {group.fields.map((field) => renderField(field, group))}

                {group.subGroups &&
                  group.subGroups.map((subGroup, subGroupIndex) => (
                    <Box
                      key={subGroup.id}
                      sx={{ ml: 2, mb: 2, borderLeft: "2px solid #ccc", pl: 2 }}
                    >
                      <Typography variant="subtitle1" sx={{ mb: 1 }}>
                        {subGroup.customize_group_label || subGroup.label}
                      </Typography>
                      {subGroup.fields.map((field) =>
                        renderField(field, group, subGroupIndex)
                      )}
                    </Box>
                  ))}

                {groupIndex < template.length - 1 && <Divider sx={{ my: 3 }} />}
              </Box>
            ))}

            <Box sx={{ display: "flex", gap: 2, mt: 3 }}>
              <Button
                variant="contained"
                color="primary"
                onClick={handleSubmitInitiate}
                disabled={isSubmitting}
                sx={{ minWidth: 120 }}
              >
                {isSubmitting ? "Updating..." : "Update"}
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate("/scorecards")}
                disabled={isSubmitting}
              >
                Cancel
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
              No Scorecard Template Found
            </Typography>
            <Typography sx={{ mb: 3 }}>
              You need to set up a scorecard template before editing a scorecard.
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
        title="Confirm Update"
        message="Are you sure you want to update the scorecard information?"
      />

      <ProgressModal
        open={showProgressModal}
        message="Updating scorecard information..."
      />

      <SuccessErrorModal
        open={showResultModal}
        onClose={() => {
          setShowResultModal(false);
          if (resultModalProps.type === "success") {
            navigate("/scorecards");
          }
        }}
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

export default EditScorecard;
