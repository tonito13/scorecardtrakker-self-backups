import React, { useEffect, useState, useMemo } from "react";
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
  Breadcrumbs,
  Link,
  Avatar,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import HomeIcon from "@mui/icons-material/Home";
import GroupIcon from "@mui/icons-material/Group";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import { AxiosInstance } from "../utils/AxiosInstance";
import ConfirmationModal from "./ConfirmationModal";
import ProgressModal from "./ProgressModal";
import SuccessErrorModal from "./SuccessErrorModal";
import { useNavigate } from "react-router-dom";
import debounce from "lodash/debounce";

const AddRoleLevel = () => {
  const axios = AxiosInstance();
  const navigate = useNavigate();
  const [template, setTemplate] = useState([]);
  const [templateId, setTemplateId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [jobRoles, setJobRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showNoTemplateModal, setShowNoTemplateModal] = useState(false);
  const [resultModalProps, setResultModalProps] = useState({
    type: "success",
    message: "",
  });

  const generateRoleLevelUniqueId = () => {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, ""); // e.g., "20250606"
    const randomHex = Math.floor(Math.random() * 0xffffffff)
      .toString(16)
      .padStart(8, "0")
      .toUpperCase(); // e.g., "A1B2C3D4"
    return `rl-${dateStr}-${randomHex}`;
  };

  const [roleLevelUniqueId] = useState(generateRoleLevelUniqueId());

  useEffect(() => {
    const fetchData = async () => {
      await fetchTemplate();
      await fetchJobRoles();
    };
    fetchData();
  }, []);

  const fetchTemplate = async () => {
    try {
      const res = await axios.get("/templates-settings/getRoleLevelForm.json");
      if (res.data.success && res.data.data.length > 0) {
        const data = res.data.data[0];
        setTemplate(data.structure);
        setTemplateId(data.id);
      } else {
        setShowNoTemplateModal(true);
      }
    } catch (err) {
      setResultModalProps({
        type: "error",
        message: "Failed to load role level template.",
      });
      setShowResultModal(true);
    } finally {
      setLoading(false);
    }
  };


  const handleChange = (groupId, fieldId, value) => {
    const group = template.find((g) => g.id === groupId);
    const field = group?.fields.find((f) => f.id === fieldId);
    const displayLabel = field?.customize_field_label || field?.label || fieldId;
    const errorKey = `${groupId}_${fieldId}`;
    let error = null;
    let sanitizedValue = value;

    if (field) {
      if (field.type === "number" && value !== "") {
        const numValue = Number(value);
        if (isNaN(numValue)) {
          error = `${displayLabel} must be a valid number.`;
          sanitizedValue = "";
        } else {
          sanitizedValue = numValue;
        }
      } else if (field.type === "multi-select" && Array.isArray(value)) {
        if (field.is_required && value.length === 0) {
          error = `${displayLabel} is required.`;
        }
      } else if (field.type === "select" && value) {
        if (field.options && !field.options.includes(value)) {
          error = `Please select a valid option for ${displayLabel}.`;
        }
      } else if (typeof value === "string") {
        sanitizedValue = value
          .replace(/[\u200B-\u200D\uFEFF]/g, "")
          .replace(/,{2,}/g, ",")
          .replace(/^,+|,+$/g, "");
      }

      if (
        field.is_required &&
        (!sanitizedValue ||
          (typeof sanitizedValue === "string" && sanitizedValue.trim() === "") ||
          (field.type === "number" && sanitizedValue === ""))
      ) {
        error = `${displayLabel} is required.`;
      }

      if (field.type === "text" || field.type === "textarea") {
        const maxLength = field.type === "textarea" ? 1000 : 255;
        if (sanitizedValue.length > maxLength) {
          error = `${displayLabel} must be at most ${maxLength} characters.`;
        }
        if (displayLabel === "Name") {
          const nameRegex = /^[A-Za-z0-9\s\-_&]+$/;
          if (!nameRegex.test(sanitizedValue)) {
            error = `${displayLabel} can only contain letters, numbers, spaces, hyphens, underscores, or ampersands.`;
          } else if (sanitizedValue.length < 3) {
            error = `${displayLabel} must be at least 3 characters.`;
          }
        }
      }

      if (field.type === "number" && sanitizedValue !== "") {
        if (sanitizedValue < 0) {
          error = `${displayLabel} cannot be negative.`;
        }
      }

      setAnswers((prev) => ({
        ...prev,
        [groupId]: { ...prev[groupId], [fieldId]: sanitizedValue },
      }));

      setErrors((prev) => ({
        ...prev,
        [errorKey]: error,
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    let isValid = true;

    template.forEach((group) => {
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
            newErrors[errorKey] = `${displayLabel} is required.`;
            isValid = false;
          }
        }

        if (!value || (typeof value === "string" && value.trim() === "")) {
          return;
        }

        if (field.type === "text" || field.type === "textarea") {
          const maxLength = field.type === "textarea" ? 1000 : 255;
          if (value.length > maxLength) {
            newErrors[errorKey] = `${displayLabel} must be at most ${maxLength} characters.`;
            isValid = false;
          }
          if (displayLabel === "Name") {
            const nameRegex = /^[A-Za-z0-9\s\-_&]+$/;
            if (!nameRegex.test(value)) {
              newErrors[errorKey] = `${displayLabel} can only contain letters, numbers, spaces, hyphens, underscores, or ampersands.`;
              isValid = false;
            }
            if (value.length < 3) {
              newErrors[errorKey] = `${displayLabel} must be at least 3 characters.`;
              isValid = false;
            }
          }
        }

        if (field.type === "number") {
          const numValue = Number(value);
          if (isNaN(numValue)) {
            newErrors[errorKey] = `${displayLabel} must be a valid number.`;
            isValid = false;
          } else if (numValue < 0) {
            newErrors[errorKey] = `${displayLabel} cannot be negative.`;
            isValid = false;
          }
        }

        if (field.type === "select" && value) {
          if (field.options && !field.options.includes(value)) {
            newErrors[errorKey] = `Please select a valid option for ${displayLabel}.`;
            isValid = false;
          }
        }

        if (field.type === "multi-select" && field.dynamicOptions && Array.isArray(value)) {
          const validIds = jobRoles.map((r) => r.job_role_unique_id);
          if (value.some((v) => !validIds.includes(v))) {
            newErrors[errorKey] = "Selected job roles are not valid.";
            isValid = false;
          }
        }
      });
    });

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmitInitiate = () => {
    if (!validateForm()) {
      setResultModalProps({
        type: "error",
        message: "Please fill all required fields and correct any errors.",
      });
      setShowResultModal(true);
      return;
    }
    setShowConfirmModal(true);
  };

  const handleSubmit = async () => {
    setShowConfirmModal(false);
    setShowProgressModal(true);

    try {
      // Prepare data
      const answersData = {};
      Object.entries(answers).forEach(([groupId, fields]) => {
        answersData[groupId] = {};
        Object.entries(fields).forEach(([fieldId, value]) => {
          answersData[groupId][fieldId] = value;
        });
      });

      const formData = new FormData();
      formData.append("template_id", templateId);
      formData.append("roleLevelUniqueId", roleLevelUniqueId);
      formData.append("answers", JSON.stringify(answersData));

      const response = await axios.post("/role-levels/addRoleLevel.json", formData);
      if (!response.data.success) {
        throw new Error(response.data.message || "Failed to save role level data.");
      }

      setShowProgressModal(false);
      setResultModalProps({
        type: "success",
        message: "Role level added successfully!",
      });
      setShowResultModal(true);
      setAnswers({});
      setErrors({});
      setTimeout(() => navigate("/roles/levels"), 2000);
    } catch (err) {
      setShowProgressModal(false);
      setResultModalProps({
        type: "error",
        message: err.message || "Failed to add role level. Please try again.",
      });
      setShowResultModal(true);
    }
  };

  const handleSetupTemplate = () => navigate("/settings/role-level-template");

  const renderField = (field, group) => {
    const fieldId = field.id;
    const groupId = group.id;
    const value = answers[groupId]?.[fieldId] || (field.type === "multi-select" ? [] : field.type === "number" ? "" : "");
    const error = errors[`${groupId}_${fieldId}`];
    const displayLabel = field.customize_field_label || field.label;

    if (field.type === "multi-select" && field.dynamicOptions) {
      return (
        <Autocomplete
          key={fieldId}
          multiple
          options={jobRoles.map((role) => ({
            label: role.official_designation,
            value: role.job_role_unique_id,
          }))}
          getOptionLabel={(opt) => opt.label}
          isOptionEqualToValue={(option, value) => option.value === value.value}
          value={
            Array.isArray(value)
              ? value
                  .map((val) => jobRoles.find((r) => r.job_role_unique_id === val))
                  .filter(Boolean)
                  .map((r) => ({
                    label: r.official_designation,
                    value: r.job_role_unique_id,
                  }))
              : []
          }
          onChange={(e, newValue) =>
            handleChange(groupId, fieldId, newValue.map((v) => v.value))
          }
          renderInput={(params) => (
            <TextField
              {...params}
              label={displayLabel}
              fullWidth
              error={!!error}
              helperText={error}
              required={field.is_required}
              sx={{ my: 2 }}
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
          value={value || ""}
          onChange={(e) => handleChange(groupId, fieldId, e.target.value)}
          sx={{ my: 2 }}
          error={!!error}
          helperText={error}
          required={field.is_required}
        >
          {field.options.map((opt, i) => (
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
        value={value || ""}
        onChange={(e) => handleChange(groupId, fieldId, e.target.value)}
        sx={{ my: 2 }}
        multiline={field.type === "textarea"}
        rows={field.type === "textarea" ? 3 : 1}
        error={!!error}
        helperText={error}
        required={field.is_required}
        inputProps={field.type === "number" ? { min: 0 } : {}}
      />
    );
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" p={4}>
        <CircularProgress />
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
            navigate('/roles/levels');
          }}
          sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}
        >
          <GroupIcon sx={{ mr: 0.5 }} fontSize="small" />
          Role Levels
        </Link>
        <Typography color="text.primary" sx={{ display: 'flex', alignItems: 'center' }}>
          <GroupIcon sx={{ mr: 0.5 }} fontSize="small" />
          Add Role Level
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
            Add Role Level
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Create a new role level with detailed requirements and benefits
          </Typography>
        </Box>
        <IconButton
          onClick={() => navigate("/role-levels")}
          aria-label="Go back"
        >
          <ArrowBackIcon />
        </IconButton>
      </Box>

      <Box sx={{ mt: 4 }}>
        <Paper sx={{ p: 3 }}>
        {template.map((group) => (
          <Box key={group.id} mb={4}>
            <Typography variant="h6" color="primary">
              {group.customize_group_label}
            </Typography>
            {group.fields.map((field) => renderField(field, group))}
          </Box>
        ))}
        <Button variant="contained" color="primary" onClick={handleSubmitInitiate}>
          Submit Role Level
        </Button>
      </Paper>
      </Box>
      <ConfirmationModal
        open={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={handleSubmit}
        title="Confirm Submission"
        message="Are you sure you want to submit the role level?"
      />
      <ProgressModal
        open={showProgressModal}
        message="Submitting role level..."
      />
      <SuccessErrorModal
        open={showResultModal}
        onClose={() => setShowResultModal(false)}
        type={resultModalProps.type}
        message={resultModalProps.message}
      />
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
              You need to set up a role level template before adding a role level.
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
    </Box>
  );
};

export default AddRoleLevel;