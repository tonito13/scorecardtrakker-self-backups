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
import GroupIcon from "@mui/icons-material/Group";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import { AxiosInstance } from "../utils/AxiosInstance";
import ConfirmationModal from "./ConfirmationModal";
import ProgressModal from "./ProgressModal";
import SuccessErrorModal from "./SuccessErrorModal";
import { useNavigate, useParams } from "react-router-dom";

const BASE_FILE_URL = import.meta.env.VITE_FILE_BASE_URL;

// Custom hook for form validation
const useFormValidation = (template, answers) => {
  return useMemo(() => {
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

          if (["First Name", "Last Name"].includes(displayLabel)) {
            const nameRegex = /^[A-Za-z\s'-]+$/;
            if (!nameRegex.test(value)) {
              errors[errorKey] = `${displayLabel} can only contain letters, spaces, hyphens, or apostrophes.`;
              isValid = false;
            }
            if (value.length < 2) {
              errors[errorKey] = `${displayLabel} must be at least 2 characters.`;
              isValid = false;
            }
          }

          if (displayLabel === "Email Address") {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
              errors[errorKey] = "Please enter a valid email address.";
              isValid = false;
            }
          }

          if (displayLabel === "Password") {
            const passwordRegex =
              /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
            if (!passwordRegex.test(value)) {
              errors[errorKey] =
                "Password must be at least 8 characters, including uppercase, lowercase, number, and special character.";
              isValid = false;
            }
          }

          if (displayLabel === "Phone Number") {
            const phoneRegex = /^\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})$/;
            if (!phoneRegex.test(value)) {
              errors[errorKey] = "Please enter a valid phone number (e.g., (123) 456-7890).";
              isValid = false;
            }
          }

          if (displayLabel === "Zip Code") {
            const zipRegex = /^\d{5}$/;
            if (!zipRegex.test(value)) {
              errors[errorKey] = "Zip Code must be exactly 5 digits.";
              isValid = false;
            }
          }
        }

        if (field.type === "date" && value && dayjs(value).isValid()) {
          if (displayLabel === "Date of Birth") {
            const today = dayjs();
            const age = today.diff(value, "year");
            if (age < 18) {
              errors[errorKey] = "Employee must be at least 18 years old.";
              isValid = false;
            }
            if (age > 100) {
              errors[errorKey] = "Date of Birth seems invalid.";
              isValid = false;
            }
          }
          if (displayLabel === "Start Date") {
            const today = dayjs();
            if (dayjs(value).isAfter(today)) {
              errors[errorKey] = "Start Date cannot be in the future.";
              isValid = false;
            }
            const dob = answers[group.id]?.["date_of_birth"];
            if (dob && dayjs(value).diff(dob, "year") < 18) {
              errors[errorKey] = "Start Date must be at least 18 years after Date of Birth.";
              isValid = false;
            }
          }
        }

        if (field.type === "file" && value instanceof File) {
          const maxSize = 5 * 1024 * 1024;
          const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
          if (value.size > maxSize) {
            errors[errorKey] = `${displayLabel} must be less than 5MB.`;
            isValid = false;
          }
          if (!allowedTypes.includes(value.type)) {
            errors[errorKey] = `${displayLabel} must be a JPG, PNG, or PDF file.`;
            isValid = false;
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

            if (field.type === "file" && value instanceof File) {
              const maxSize = 5 * 1024 * 1024;
              const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
              if (value.size > maxSize) {
                errors[errorKey] = `${displayLabel} must be less than 5MB.`;
                isValid = false;
              }
              if (!allowedTypes.includes(value.type)) {
                errors[errorKey] = `${displayLabel} must be a JPG, PNG, or PDF file.`;
                isValid = false;
              }
            }
          });
        });
      }
    });

    return { errors, isValid };
  }, [template, answers]);
};

// Custom hook for API calls
const useApiCalls = () => {
  const axios = AxiosInstance();
  
  const fetchTemplate = useCallback(async () => {
    try {
      const res = await axios.get("/employee-templates/getEmployeeTemplate.json");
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

  const fetchEmployeeData = useCallback(async (employee_unique_id) => {
    try {
      const res = await axios.post("/employees/getEmployeeFieldsAndAnswers.json", {
        employee_unique_id,
      });
      if (!res.data.success) {
        throw new Error(res.data.message || "Failed to fetch employee data");
      }
      return { answers: res.data.data.answers || {} };
    } catch (error) {
      throw new Error(error.response?.data?.message || "Failed to fetch employee data");
    }
  }, []);

  const fetchJobRoles = useCallback(async () => {
    try {
      const res = await axios.get("/job-roles/getJobRoles.json");
      if (!res.data.success) {
        throw new Error(res.data.message || "Failed to fetch job roles");
      }
      const roles = res.data.data
        .map((role) => role.job_role_unique_id)
        .filter((id) => id && typeof id === "string" && id.trim() !== "");
      const roleNames = {};
      res.data.data.forEach((role) => {
        roleNames[role.job_role_unique_id] =
          role.name || role.official_designation || role.job_role_unique_id;
      });
      return { jobRoles: roles, jobRoleNames: roleNames };
    } catch (error) {
      throw new Error(error.response?.data?.message || "Failed to fetch job roles");
    }
  }, []);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await axios.get("/employees/getEmployees.json");
      if (!res.data.success) {
        throw new Error(res.data.message || "Failed to fetch employees");
      }
      return { employees: res.data.data || [] };
    } catch (error) {
      throw new Error(error.response?.data?.message || "Failed to fetch employees");
    }
  }, []);

  const fetchReportingRelationships = useCallback(async () => {
    try {
      const res = await axios.get("/employees/getReportingRelationships.json");
      if (!res.data.success) {
        throw new Error(res.data.message || "Failed to fetch reporting relationships");
      }
      return { reportingRelationships: res.data.data || {} };
    } catch (error) {
      throw new Error(error.response?.data?.message || "Failed to fetch reporting relationships");
    }
  }, []);

  const updateEmployee = useCallback(async (answers, templateId, employee_unique_id) => {
    const answersData = {};
    Object.entries(answers).forEach(([groupId, fields]) => {
      answersData[groupId] = {};
      Object.entries(fields).forEach(([fieldKey, value]) => {
        answersData[groupId][fieldKey] = value instanceof File ? null : value;
      });
    });

    const formData = new FormData();
    formData.append("template_id", templateId);
    formData.append("employee_unique_id", employee_unique_id);
    formData.append("answers", JSON.stringify(answersData));

    const employeeResponse = await axios.post("/employees/updateEmployee.json", formData);
    if (!employeeResponse.data.success) {
      throw new Error(employeeResponse.data.message || "Failed to update employee data.");
    }

    return employeeResponse.data.answer_id;
  }, []);

  const updateUploadFiles = useCallback(async (answers, employee_unique_id, answerId) => {
    const fileFormData = new FormData();
    fileFormData.append("employee_unique_id", employee_unique_id);
    fileFormData.append("answerId", answerId);
    const fileFields = [];
    Object.entries(answers).forEach(([groupId, fields]) => {
      Object.entries(fields).forEach(([fieldKey, value]) => {
        if (value instanceof File) {
          fileFormData.append(`files[${groupId}_${fieldKey}]`, value);
          fileFields.push({ groupId, fieldKey });
        }
      });
    });

    if (fileFields.length > 0) {
      const fileUploadResponse = await axios.post("/employees/updateUploadFiles.json", fileFormData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (!fileUploadResponse.data.success) {
        throw new Error(
          fileUploadResponse.data.message ||
            "Failed to upload files. Employee data updated, but files are missing."
        );
      }
    }
  }, []);

  return { 
    fetchTemplate, 
    fetchEmployeeData, 
    fetchJobRoles, 
    fetchEmployees, 
    fetchReportingRelationships,
    updateEmployee,
    updateUploadFiles
  };
};

const EditEmployee = () => {
  const navigate = useNavigate();
  const { employee_unique_id } = useParams();
  
  // State management
  const [template, setTemplate] = useState(null);
  const [answers, setAnswers] = useState({});
  const [templateId, setTemplateId] = useState(null);
  const [jobRoles, setJobRoles] = useState([]);
  const [jobRoleNames, setJobRoleNames] = useState({});
  const [employees, setEmployees] = useState([]);
  const [reportingRelationships, setReportingRelationships] = useState({});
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
  const [showPassword, setShowPassword] = useState({});

  // Custom hooks
  const { 
    fetchTemplate, 
    fetchEmployeeData, 
    fetchJobRoles, 
    fetchEmployees, 
    fetchReportingRelationships,
    updateEmployee,
    updateUploadFiles
  } = useApiCalls();
  const { errors, isValid } = useFormValidation(template, answers);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [
          templateData,
          employeeData,
          jobRolesData,
          employeesData,
          relationshipsData
        ] = await Promise.all([
          fetchTemplate(),
          fetchEmployeeData(employee_unique_id),
          fetchJobRoles(),
          fetchEmployees(),
          fetchReportingRelationships(),
        ]);

        setTemplate(templateData.template);
        setTemplateId(templateData.templateId);
        setAnswers(employeeData.answers);
        setJobRoles(jobRolesData.jobRoles);
        setJobRoleNames(jobRolesData.jobRoleNames);
        setEmployees(employeesData.employees);
        setReportingRelationships(relationshipsData.reportingRelationships);

        if (!templateData.hasTemplate) {
          setShowNoTemplateModal(true);
        }
      } catch (error) {
        console.error("Failed to load data:", error);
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
  }, [employee_unique_id, fetchTemplate, fetchEmployeeData, fetchJobRoles, fetchEmployees, fetchReportingRelationships, retryCount]);

  // Reset password fields on template load
  useEffect(() => {
    if (!template || Object.keys(answers).length === 0) return;

    const newAnswers = { ...answers };

    template.forEach((group) => {
      // Top-level fields
      group.fields.forEach((field) => {
        const key = field.id;
        const displayLabel = field.customize_field_label || field.label;
        if (displayLabel === "Password" && newAnswers[group.id]?.[key]) {
          newAnswers[group.id][key] = "";
        }
      });

      // Subgroup fields
      if (group.subGroups) {
        group.subGroups.forEach((subGroup, subGroupIndex) => {
          subGroup.fields.forEach((field) => {
            const key = `${field.id}_${subGroupIndex}`;
            const displayLabel = field.customize_field_label || field.label;
            if (displayLabel === "Password" && newAnswers[group.id]?.[key]) {
              newAnswers[group.id][key] = "";
            }
          });
        });
      }
    });

    setAnswers(newAnswers);
  }, [template]);

  // Form handlers
  const handleChange = useCallback((groupId, fieldId, value, subGroupIndex = null) => {
    const key = subGroupIndex !== null ? `${fieldId}_${subGroupIndex}` : fieldId;
    const group = template.find((g) => g.id === groupId);
    const field =
      group.fields.find((f) => f.id === fieldId) ||
      (group.subGroups &&
        group.subGroups[subGroupIndex]?.fields.find((f) => f.id === fieldId));
    const displayLabel = field?.customize_field_label || field?.label || fieldId;

    setAnswers((prev) => {
      const updatedGroup = { ...prev[groupId], [key]: value };
      if (displayLabel === "Job Role" || displayLabel === "Job Title") {
        delete updatedGroup.reports_to;
      }
      return {
        ...prev,
        [groupId]: updatedGroup,
      };
    });
  }, [template]);

  const handleTogglePassword = useCallback((groupId, fieldId, subGroupIndex = null) => {
    const key =
      subGroupIndex !== null
        ? `${groupId}_${fieldId}_${subGroupIndex}`
        : `${groupId}_${fieldId}`;
    setShowPassword((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }, []);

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
      const answerId = await updateEmployee(answers, templateId, employee_unique_id);
      await updateUploadFiles(answers, employee_unique_id, answerId);

      setShowProgressModal(false);
      setResultModalProps({
        type: "success",
        message: "Employee updated successfully!",
      });
      setShowResultModal(true);
    } catch (error) {
      setShowProgressModal(false);
      console.error("Submit error:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to update employee. Please try again.";
      setResultModalProps({
        type: "error",
        message: errorMessage,
      });
      setShowResultModal(true);
    } finally {
      setIsSubmitting(false);
    }
  }, [answers, templateId, employee_unique_id, updateEmployee, updateUploadFiles]);

  const handleSetupTemplate = useCallback(() => {
    navigate("/settings/employee-template");
  }, [navigate]);

  // Render field based on type
  const renderField = useCallback((field, group, subGroupIndex = null) => {
    const key = subGroupIndex !== null ? `${field.id}_${subGroupIndex}` : field.id;
    const fieldValue = answers[group.id]?.[key] || (field.type === "checkbox" ? false : "");
    const errorKey = `${group.id}_${key}`;
    const hasError = !!errors[errorKey];
    const displayLabel = field.customize_field_label || field.label;
    const passwordKey =
      subGroupIndex !== null
        ? `${group.id}_${field.id}_${subGroupIndex}`
        : `${group.id}_${field.id}`;
    const isPasswordField =
      field.label === "Password" || field.customize_field_label === "Password";
    const isEmployeeIdField = displayLabel === "Employee ID";

    if (
      (field.label === "Job Role" ||
        field.customize_field_label === "Job Title" ||
        field.label === "Reports To") &&
      group.label === "Employment Details" &&
      field.dynamicOptions
    ) {
      const isReportsTo = field.label === "Reports To";
      let filteredEmployees = employees;
      
      if (isReportsTo) {
        const jobRoleField = group.fields.find(
          (f) =>
            f.label === "Job Role" || f.customize_field_label === "Job Title"
        );
        const jobRoleValue = jobRoleField
          ? answers[group.id]?.[jobRoleField.id]
          : "";
        const reportingRole = jobRoleValue
          ? reportingRelationships[jobRoleValue]
          : null;

        if (reportingRole) {
          filteredEmployees = employees.filter(
            (emp) => emp.job_role === reportingRole
          );
        } else {
          filteredEmployees = [];
        }
      }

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
          {isReportsTo ? (
            filteredEmployees.length > 0 ? (
              filteredEmployees.map((emp) => (
                <MenuItem
                  key={emp.employee_unique_id}
                  value={emp.employee_unique_id}
                >
                  {`${emp.first_name} ${emp.last_name} (${
                    jobRoleNames[emp.job_role] || emp.job_role
                  })`}
                </MenuItem>
              ))
            ) : (
              <MenuItem disabled>No employees available</MenuItem>
            )
          ) : jobRoles.length > 0 ? (
            jobRoles.map((opt) => (
              <MenuItem key={opt} value={opt}>
                {jobRoleNames[opt] || opt}
              </MenuItem>
            ))
          ) : (
            <MenuItem disabled>No job roles available</MenuItem>
          )}
          {fieldValue &&
            (isReportsTo
              ? filteredEmployees.length > 0 &&
                !filteredEmployees
                  .map((emp) => emp.employee_unique_id)
                  .includes(fieldValue)
              : jobRoles.length > 0 && !jobRoles.includes(fieldValue)) && (
              <MenuItem value={fieldValue} disabled>
                {fieldValue} (Inactive)
              </MenuItem>
            )}
        </TextField>
      );
    }

    switch (field.type) {
      case "text":
      case "textarea":
        if (isPasswordField && field.type === "text") {
          return (
            <TextField
              key={field.id}
              label={displayLabel}
              value={fieldValue}
              fullWidth
              type={showPassword[passwordKey] ? "text" : "password"}
              onChange={(e) =>
                handleChange(group.id, field.id, e.target.value, subGroupIndex)
              }
              sx={{ my: 2 }}
              error={hasError}
              helperText={errors[errorKey]}
              required={field.is_required}
              disabled={isSubmitting || isEmployeeIdField}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() =>
                        handleTogglePassword(group.id, field.id, subGroupIndex)
                      }
                      edge="end"
                      aria-label={
                        showPassword[passwordKey]
                          ? "Hide password"
                          : "Show password"
                      }
                    >
                      {showPassword[passwordKey] ? (
                        <VisibilityOff />
                      ) : (
                        <Visibility />
                      )}
                    </IconButton>
                    {field.help_text && (
                      <Tooltip title={field.help_text} arrow>
                        <IconButton size="small" edge="end">
                          <HelpOutline fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </InputAdornment>
                ),
              }}
            />
          );
        }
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
            sx={{ my: 2 }}
            error={hasError}
            helperText={errors[errorKey]}
            required={field.is_required}
            disabled={isSubmitting || isEmployeeIdField}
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
            sx={{ my: 2 }}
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
              sx={{ my: 2, width: "100%" }}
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

      case "file":
        const filePath = typeof fieldValue === "string" ? fieldValue : null;
        const fileName = filePath ? filePath.split("/").pop() : null;
        const fileUrl = filePath ? `${BASE_FILE_URL}${filePath}` : null;

        return (
          <Box key={field.id} sx={{ my: 2 }}>
            <TextField
              type="file"
              label={displayLabel}
              onChange={(e) =>
                handleChange(group.id, field.id, e.target.files[0], subGroupIndex)
              }
              fullWidth
              error={hasError}
              helperText={
                errors[errorKey] ||
                (filePath ? "Select a new file to replace the current one" : "")
              }
              required={field.is_required && !filePath}
              disabled={isSubmitting}
              InputLabelProps={{ shrink: true }}
              inputProps={{ accept: "image/jpeg,image/png,application/pdf" }}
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

            {filePath && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="body2" sx={{ mb: 0.5 }}>
                  Current file:{" "}
                  <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                    {fileName}
                  </a>
                </Typography>
                <Button
                  size="small"
                  onClick={() => handleChange(group.id, field.id, "", subGroupIndex)}
                  disabled={isSubmitting}
                >
                  Remove File
                </Button>
              </Box>
            )}
          </Box>
        );

      default:
        return null;
    }
  }, [answers, errors, handleChange, handleTogglePassword, showPassword, employees, jobRoles, jobRoleNames, reportingRelationships, isSubmitting]);

  // Loading state
  if (isLoading) {
    return (
      <Box sx={{ maxWidth: 1024, mx: "auto", p: 3 }}>
        <LinearProgress
          sx={{ position: "absolute", top: 64, left: 0, width: "100%" }}
        />
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 200 }}>
          <Typography variant="h6" color="text.secondary">
            Loading employee data...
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
          Edit Employee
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
        <IconButton
          onClick={() => navigate("/employee-management/employees")}
          aria-label="Go back"
          sx={{ mr: 1 }}
        >
          <ArrowBackIcon />
        </IconButton>
        <Avatar sx={{ bgcolor: 'primary.main', width: 56, height: 56 }}>
          <GroupIcon fontSize="large" />
        </Avatar>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h4" fontWeight="bold" color="primary.main">
            Edit Employee
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Update employee information and details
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
                disabled={isSubmitting || !isValid}
                sx={{ minWidth: 120 }}
              >
                {isSubmitting ? "Updating..." : "Update"}
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate("/employee-management/employees")}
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
              No Employee Template Found
            </Typography>
            <Typography sx={{ mb: 3 }}>
              You need to set up an employee template before editing an employee.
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
        message="Are you sure you want to update the employee information?"
      />

      <ProgressModal
        open={showProgressModal}
        message="Updating employee information..."
      />

      <SuccessErrorModal
        open={showResultModal}
        onClose={() => {
          setShowResultModal(false);
          if (resultModalProps.type === "success") {
            navigate("/employee-management/employees");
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

export default EditEmployee;