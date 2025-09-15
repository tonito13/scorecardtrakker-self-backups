import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Box,
  Typography,
  TextField,
  MenuItem,
  Button,
  Paper,
  CircularProgress,
  Autocomplete,
  Modal,
  Fade,
  IconButton,
  LinearProgress,
  Alert,
  Snackbar,
  FormHelperText,
  InputAdornment,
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
import { useNavigate, useParams } from "react-router-dom";

// Custom hook for form validation
const useFormValidation = (template, answers) => {
  return useMemo(() => {
    const errors = {};
    let isValid = true;

    template?.forEach((group) => {
      group.fields.forEach((field) => {
        const value = answers[group.id]?.[field.id];
        const displayLabel = field.customize_field_label || field.label;
        const errorKey = `${group.id}_${field.id}`;

        if (field.is_required) {
          if (
            !value ||
            (typeof value === "string" && value.trim() === "") ||
            (field.type === "number" && value === "") ||
            (field.type === "multi-select" && Array.isArray(value) && value.length === 0)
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
          if (displayLabel === "Name") {
            const nameRegex = /^[A-Za-z0-9\s\-_&]+$/;
            if (!nameRegex.test(value)) {
              errors[errorKey] = `${displayLabel} can only contain letters, numbers, spaces, hyphens, underscores, or ampersands.`;
              isValid = false;
            }
            if (value.length < 3) {
              errors[errorKey] = `${displayLabel} must be at least 3 characters.`;
              isValid = false;
            }
          }
        }

        if (field.type === "number") {
          const numValue = Number(value);
          if (isNaN(numValue)) {
            errors[errorKey] = `${displayLabel} must be a valid number.`;
            isValid = false;
          } else if (numValue < 0) {
            errors[errorKey] = `${displayLabel} cannot be negative.`;
            isValid = false;
          }
        }

        if (field.type === "select" && value) {
          if (field.options && !field.options.includes(value)) {
            errors[errorKey] = `Please select a valid option for ${displayLabel}.`;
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
  
  const fetchTemplate = useCallback(async () => {
    try {
      const res = await axios.get("/templates-settings/getRoleLevelForm.json");
      if (res.data.success && res.data.data.length > 0) {
        return {
          template: res.data.data[0].structure,
          templateId: res.data.data[0].id,
          hasTemplate: true,
        };
      } else {
        return { hasTemplate: false };
      }
    } catch (error) {
      throw new Error(error.response?.data?.message || "Failed to load role level template");
    }
  }, []);

  const fetchRoleLevelDetails = useCallback(async (level_unique_id) => {
    try {
      const res = await axios.post("/role-levels/getEditRoleLevelDetail.json", {
        level_unique_id,
      });
      if (!res.data.success) {
        throw new Error(res.data.message || "Failed to load role level details.");
      }

      const structure = res.data.data.structure;
      const fields = res.data.data.fields || {};
      const initialAnswers = {};

      structure.forEach((group) => {
        const groupId = group.id;
        initialAnswers[groupId] = {};
        group.fields.forEach((field) => {
          const fieldId = field.id;
          if (fields[groupId] && fields[groupId][fieldId] !== undefined) {
            initialAnswers[groupId][fieldId] =
              field.type === "multi-select" && !Array.isArray(fields[groupId][fieldId])
                ? [fields[groupId][fieldId]]
                : field.type === "number"
                  ? fields[groupId][fieldId] !== null
                    ? Number(fields[groupId][fieldId])
                    : ""
                  : fields[groupId][fieldId];
          }
        });
      });

      return { answers: initialAnswers };
    } catch (error) {
      throw new Error(error.response?.data?.message || "Failed to load role level details");
    }
  }, []);

  const updateRoleLevel = useCallback(async (answers, templateId, level_unique_id) => {
    const answersData = {};
    Object.entries(answers).forEach(([groupId, fields]) => {
      answersData[groupId] = { ...fields };
    });

    const formData = new FormData();
    formData.append("level_unique_id", level_unique_id);
    formData.append("template_id", templateId);
    formData.append("answers", JSON.stringify(answersData));

    const response = await axios.post("/role-levels/updateRoleLevel.json", formData);
    if (!response.data.success) {
      throw new Error(response.data.message || "Failed to update role level data.");
    }
    return response;
  }, []);

  return { fetchTemplate, fetchRoleLevelDetails, updateRoleLevel };
};

const EditRoleLevel = () => {
  const navigate = useNavigate();
  const { level_unique_id } = useParams();

  // State management
  const [template, setTemplate] = useState([]);
  const [templateId, setTemplateId] = useState(null);
  const [answers, setAnswers] = useState({});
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
  const { fetchTemplate, fetchRoleLevelDetails, updateRoleLevel } = useApiCalls();
  const { errors, isValid } = useFormValidation(template, answers);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [templateData, roleLevelData] = await Promise.all([
          fetchTemplate(),
          fetchRoleLevelDetails(level_unique_id),
        ]);

        if (templateData.hasTemplate) {
          setTemplate(templateData.template);
          setTemplateId(templateData.templateId);
          setAnswers(roleLevelData.answers);
        } else {
          setShowNoTemplateModal(true);
        }
      } catch (error) {
        console.error("Failed to load data:", error);
        setSnackbar({
          open: true,
          message: error.message || "Failed to load data.",
          severity: "error",
        });
        setShowNoTemplateModal(true);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [level_unique_id, fetchTemplate, fetchRoleLevelDetails, retryCount]);

  // Form handlers
  const handleChange = useCallback((groupId, fieldId, value) => {
    const group = template.find((g) => g.id === groupId);
    const field = group?.fields.find((f) => f.id === fieldId);
    const displayLabel = field?.customize_field_label || field?.label || fieldId;
    let sanitizedValue = value;

    if (field) {
      if (field.type === "number" && value !== "") {
        const numValue = Number(value);
        if (isNaN(numValue)) {
          sanitizedValue = "";
        } else {
          sanitizedValue = numValue;
        }
      } else if (field.type === "multi-select" && Array.isArray(value)) {
        // No sanitization needed for multi-select
      } else if (field.type === "select" && value) {
        // No sanitization needed for select
      } else if (typeof value === "string") {
        sanitizedValue = value
          .replace(/[\u200B-\u200D\uFEFF]/g, "")
          .replace(/,{2,}/g, ",")
          .replace(/^,+|,+$/g, "");
      }

      setAnswers((prev) => ({
        ...prev,
        [groupId]: { ...prev[groupId], [fieldId]: sanitizedValue },
      }));
    }
  }, [template]);

  const handleRetry = useCallback(() => {
    setRetryCount(prev => prev + 1);
  }, []);

  const handleSubmitInitiate = useCallback(() => {
    if (!isValid) {
      setSnackbar({
        open: true,
        message: "Please fill all required fields and correct any errors.",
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
      await updateRoleLevel(answers, templateId, level_unique_id);
      
      setShowProgressModal(false);
      setResultModalProps({
        type: "success",
        message: "Role level updated successfully!",
      });
      setShowResultModal(true);
      setTimeout(() => navigate("/roles/levels"), 2000);
    } catch (error) {
      setShowProgressModal(false);
      console.error("Submit error:", error);
      setResultModalProps({
        type: "error",
        message: error.message || "Failed to update role level. Please try again.",
      });
      setShowResultModal(true);
    } finally {
      setIsSubmitting(false);
    }
  }, [answers, templateId, level_unique_id, updateRoleLevel, navigate]);

  const handleSetupTemplate = useCallback(() => {
    navigate("/settings/role-level-template");
  }, [navigate]);

  // Render field based on type
  const renderField = useCallback((field, group) => {
    const fieldId = field.id;
    const groupId = group.id;
    const value = answers[groupId]?.[fieldId];
    const normalizedValue =
      field.type === "multi-select" ? value || [] :
      field.type === "number" ? (value !== undefined ? value : "") :
      value || "";
    const error = errors[`${groupId}_${fieldId}`];
    const displayLabel = field.customize_field_label || field.label;

    if (field.type === "multi-select") {
      return (
        <Autocomplete
          key={fieldId}
          multiple
          fullWidth
          options={field.options || []}
          value={normalizedValue}
          onChange={(e, newVal) => handleChange(groupId, fieldId, newVal)}
          renderInput={(params) => (
            <TextField
              {...params}
              label={displayLabel}
              error={!!error}
              helperText={error}
              required={field.is_required}
              disabled={isSubmitting}
              sx={{ my: 2 }}
              InputProps={{
                ...params.InputProps,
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
          )}
        />
      );
    }

    if (field.type === "select") {
      return (
        <TextField
          key={fieldId}
          select
          fullWidth
          label={displayLabel}
          value={normalizedValue}
          onChange={(e) => handleChange(groupId, fieldId, e.target.value)}
          sx={{ my: 2 }}
          error={!!error}
          helperText={error}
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
          {field.options?.map((opt, i) => (
            <MenuItem key={i} value={opt}>
              {opt}
            </MenuItem>
          ))}
        </TextField>
      );
    }

    return (
      <TextField
        key={fieldId}
        fullWidth
        type={field.type === "number" ? "number" : "text"}
        label={displayLabel}
        value={normalizedValue}
        onChange={(e) => handleChange(groupId, fieldId, e.target.value)}
        sx={{ my: 2 }}
        multiline={field.type === "textarea"}
        rows={field.type === "textarea" ? 4 : 1}
        error={!!error}
        helperText={error}
        required={field.is_required}
        disabled={isSubmitting}
        inputProps={field.type === "number" ? { min: 0 } : {}}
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
            Loading role level data...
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
          Edit Role Level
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
            Edit Role Level
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Update role level information and settings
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
          {template.map((group) => (
            <Box key={group.id} mb={4}>
              <Typography variant="h6" color="primary.main" gutterBottom>
                {group.customize_group_label}
              </Typography>
              {group.fields.map((field) => renderField(field, group))}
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
              {isSubmitting ? "Updating..." : "Update Role Level"}
            </Button>
            <Button
              variant="outlined"
              onClick={() => navigate("/role-levels")}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
          </Box>
        </Paper>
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
              No Role Level Template Found
            </Typography>
            <Typography sx={{ mb: 3 }}>
              You need to set up a role level template before editing a role level.
            </Typography>
            <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
              <Button variant="outlined" onClick={() => setShowNoTemplateModal(false)}>
                Cancel
              </Button>
              <Button variant="contained" color="primary" onClick={handleSetupTemplate}>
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
        message="Are you sure you want to update the role level?"
      />

      <ProgressModal open={showProgressModal} message="Updating role level..." />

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

export default EditRoleLevel;
