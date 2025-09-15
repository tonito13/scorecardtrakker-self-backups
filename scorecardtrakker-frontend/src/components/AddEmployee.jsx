import React, { useEffect, useState } from "react";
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
  Breadcrumbs,
  Link,
  Avatar,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import HomeIcon from "@mui/icons-material/Home";
import GroupIcon from "@mui/icons-material/Group";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs from "dayjs";
import { AxiosInstance } from "../utils/AxiosInstance";
import ConfirmationModal from "./ConfirmationModal";
import ProgressModal from "./ProgressModal";
import SuccessErrorModal from "./SuccessErrorModal";
import { useNavigate } from "react-router-dom";

const AddEmployee = () => {
  const axios = AxiosInstance();
  const navigate = useNavigate();
  const [template, setTemplate] = useState(null);
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [templateId, setTemplateId] = useState(null);
  const [jobRoles, setJobRoles] = useState([]);
  const [jobRoleNames, setJobRoleNames] = useState({});
  const [employees, setEmployees] = useState([]);
  const [reportingRelationships, setReportingRelationships] = useState({});
  const [loadingJobRoles, setLoadingJobRoles] = useState(true);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loadingRelationships, setLoadingRelationships] = useState(true);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showNoTemplateModal, setShowNoTemplateModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [resultModalProps, setResultModalProps] = useState({
    type: "success",
    message: "",
  });
  const [showPassword, setShowPassword] = useState({});
  const [employeeUniqueId, setEmployeeUniqueId] = useState(generateUniqueId());
  function generateUniqueId() {
  const datePart = new Date()
    .toISOString()
    .split('T')[0]
    .replace(/-/g, ''); // 'YYYYMMDD'
  const randomPart = Math.random().toString(36).substring(2, 10); // 8-char lowercase
  return `euid-${datePart}-${randomPart}`;
}

  // Initialize answers structure based on template
  const initializeAnswers = (templateStructure) => {
    const initialAnswers = {};
    
    templateStructure.forEach((group) => {
      initialAnswers[group.id] = {};
      
      // Initialize main group fields
      group.fields.forEach((field) => {
        // Debug: Log field initialization
        const displayLabel = field.customize_field_label || field.label;
        if (displayLabel === "Username" || displayLabel === "Password") {
          console.log("🔍 DEBUG: initializeAnswers - Initializing field:", {
            fieldId: field.id,
            displayLabel: displayLabel,
            type: field.type,
            value: field.type === "checkbox" ? false : ""
          });
        }
        initialAnswers[group.id][field.id] = field.type === "checkbox" ? false : "";
      });
      
      // Initialize sub-group fields
      if (group.subGroups) {
        group.subGroups.forEach((subGroup, subGroupIndex) => {
          // Fix empty sub-groups for Attendance & Leave Information
          if (group.label === "Attendance & Leave Information" && 
              (!subGroup.fields || subGroup.fields.length === 0)) {
            // Add default Leave Type fields if missing
            subGroup.fields = [
              {
                id: `leave_type_${Date.now() + Math.random()}`,
                label: "Leave Type",
                type: "text",
                is_required: true,
                options: [],
                customize_field_label: "Leave Type",
              },
              {
                id: `balance_${Date.now() + Math.random()}`,
                label: "Balance",
                type: "text",
                is_required: true,
                options: [],
                customize_field_label: "Balance",
              },
            ];
          }
          
          // Fix empty sub-groups for Emergency Contact Details
          if (group.label === "Emergency Contact Details" && 
              (!subGroup.fields || subGroup.fields.length === 0)) {
            // Add default Emergency Contact fields if missing
            subGroup.fields = [
              {
                id: `emergency_contact_name_${Date.now() + Math.random()}`,
                label: "Emergency Contact Name",
                type: "text",
                is_required: true,
                options: [],
                customize_field_label: "Emergency Contact Name",
              },
              {
                id: `relationship_${Date.now() + Math.random()}`,
                label: "Relationship",
                type: "text",
                is_required: true,
                options: [],
                customize_field_label: "Relationship",
              },
              {
                id: `contact_number_${Date.now() + Math.random()}`,
                label: "Contact Number",
                type: "text",
                is_required: true,
                options: [],
                customize_field_label: "Contact Number",
              },
              {
                id: `address_${Date.now() + Math.random()}`,
                label: "Address",
                type: "text",
                is_required: false,
                options: [],
                customize_field_label: "Address",
              },
            ];
          }
          
          // Now initialize the fields
          subGroup.fields.forEach((field) => {
            const key = `${field.id}_${subGroupIndex}`;
            initialAnswers[group.id][key] = field.type === "checkbox" ? false : "";
          });
        });
      }
    });
    
    return initialAnswers;
  };

  useEffect(() => {
    const fetchTemplate = async () => {
      setIsLoading(true);
      try {
        const res = await axios.get("/employee-templates/getEmployeeTemplate.json");
        const templateData = res.data.structure;
        const templateStructure = templateData.structure || [];
        setTemplate(templateStructure);
        setTemplateId(templateData.template_id);
        
        // Initialize answers structure based on template
        if (templateStructure.length > 0) {
          const initialAnswers = initializeAnswers(templateStructure);
          setAnswers(initialAnswers);
        }
        
        if (!templateData.structure || templateData.structure.length === 0) {
          setShowNoTemplateModal(true);
        }
      } catch (err) {
        console.error("Failed to load template:", err);
        setTemplate([]);
        setShowNoTemplateModal(true);
      } finally {
        setIsLoading(false);
      }
    };

    const fetchJobRoles = async () => {
      try {
        setLoadingJobRoles(true);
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
        setJobRoles(roles);
        setJobRoleNames(roleNames);
      } catch (err) {
        console.error("Fetch job roles error:", err);
        setResultModalProps({
          type: "error",
          message: "Failed to load job roles. Please try again.",
        });
        setShowResultModal(true);
        setJobRoles([]);
      } finally {
        setLoadingJobRoles(false);
      }
    };

    const fetchEmployees = async () => {
      try {
        setLoadingEmployees(true);
        const res = await axios.get("/employees/getEmployees.json");
        if (!res.data.success) {
          throw new Error(res.data.message || "Failed to fetch employees");
        }
        setEmployees(res.data.data || []);
      } catch (err) {
        console.error("Fetch employees error:", err);
        setResultModalProps({
          type: "error",
          message: "Failed to load employees. Please try again.",
        });
        setShowResultModal(true);
        setEmployees([]);
      } finally {
        setLoadingEmployees(false);
      }
    };

    const fetchReportingRelationships = async () => {
      try {
        setLoadingRelationships(true);
        const res = await axios.get("/employees/getReportingRelationships.json");
        if (!res.data.success) {
          throw new Error(res.data.message || "Failed to fetch reporting relationships");
        }
        setReportingRelationships(res.data.data || {});
      } catch (err) {
        console.error("Fetch reporting relationships error:", err);
        setResultModalProps({
          type: "error",
          message: "Failed to load reporting relationships. Please try again.",
        });
        setShowResultModal(true);
        setReportingRelationships({});
      } finally {
        setLoadingRelationships(false);
      }
    };

    fetchTemplate();
    fetchJobRoles();
    fetchEmployees();
    fetchReportingRelationships();
  }, []);

  const handleChange = (groupId, fieldId, value, subGroupIndex = null) => {
    const group = template.find((g) => g.id === groupId);
    const field =
      group.fields.find((f) => f.id === fieldId) ||
      (group.subGroups &&
        group.subGroups[subGroupIndex]?.fields.find((f) => f.id === fieldId));
    const key = subGroupIndex !== null ? `${fieldId}_${subGroupIndex}` : fieldId;
    let error = null;
    const displayLabel = field?.customize_field_label || field?.label || fieldId;
    const errorKey = `${groupId}_${key}`;

    // Debug: Log changes to username and password fields
    if (displayLabel === "Username" || displayLabel === "Password") {
      console.log("🔍 DEBUG: handleChange - Field changed:", {
        groupId: groupId,
        fieldId: fieldId,
        displayLabel: displayLabel,
        value: value,
        subGroupIndex: subGroupIndex
      });
    }

    if (field) {
      if (
        field.is_required &&
        field.type !== "file" &&
        (!value || (typeof value === "string" && value.trim() === ""))
      ) {
        error = `${displayLabel} is required.`;
      } else if (value) {
        if (displayLabel === "Email Address") {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(value)) {
            error = "Please enter a valid email address.";
          }
        } else if (displayLabel === "Zip Code") {
          const zipRegex = /^\d{5}$/;
          if (!zipRegex.test(value)) {
            error = "Zip Code must be exactly 5 digits.";
          }
        } else if (displayLabel === "Phone Number") {
          const phoneRegex = /^\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})$/;
          if (!phoneRegex.test(value)) {
            error = "Please enter a valid phone number (e.g., (123) 456-7890).";
          }
        } else if (displayLabel === "Password") {
          const passwordRegex =
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
          if (!passwordRegex.test(value)) {
            error =
              "Password must be at least 8 characters, including uppercase, lowercase, number, and special character.";
          }
        } else if (["First Name", "Last Name"].includes(displayLabel)) {
          const nameRegex = /^[A-Za-z\s'-]+$/;
          if (!nameRegex.test(value)) {
            error = `${displayLabel} can only contain letters, spaces, hyphens, or apostrophes.`;
          } else if (value.length < 2) {
            error = `${displayLabel} must be at least 2 characters.`;
          }
        } else if (field.type === "text" || field.type === "textarea") {
          const maxLength = field.type === "textarea" ? 1000 : 255;
          if (value.length > maxLength) {
            error = `${displayLabel} must be at most ${maxLength} characters.`;
          }
        } else if (field.type === "file" && value instanceof File) {
          const maxSize = 5 * 1024 * 1024;
          const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
          if (value.size > maxSize) {
            error = `${displayLabel} must be less than 5MB.`;
          } else if (!allowedTypes.includes(value.type)) {
            error = `${displayLabel} must be a JPG, PNG, or PDF file.`;
          }
        } else if (field.type === "date" && value && dayjs(value).isValid()) {
          if (displayLabel === "Date of Birth") {
            const today = dayjs();
            const age = today.diff(value, "year");
            if (age < 18) {
              error = "Employee must be at least 18 years old.";
            } else if (age > 100) {
              error = "Date of Birth seems invalid.";
            }
          } else if (displayLabel === "Start Date") {
            const today = dayjs();
            if (dayjs(value).isAfter(today)) {
              error = "Start Date cannot be in the future.";
            }
          }
        } else if (displayLabel === "Reports To" && field.dynamicOptions) {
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
          const validEmployeeIds = reportingRole
            ? employees
                .filter((emp) => emp.job_role === reportingRole)
                .map((emp) => emp.employee_unique_id)
            : [];
          if (value && !validEmployeeIds.includes(value)) {
            error = "Selected employee is not valid for the selected job role.";
          }
        }
      }
    }

    setAnswers((prev) => {
      const updatedGroup = { ...prev[groupId], [key]: value };
      // Clear Reports To field if Job Role or Job Title is changed
      if (displayLabel === "Job Role" || displayLabel === "Job Title") {
        const reportsToField = group.fields.find(
          (f) => f.label === "Reports To" || f.customize_field_label === "Reports To"
        );
        if (reportsToField) {
          delete updatedGroup[reportsToField.id];
        }
      }
      return {
        ...prev,
        [groupId]: updatedGroup,
      };
    });

    setErrors((prev) => ({
      ...prev,
      [errorKey]: error,
    }));
  };

  const handleTogglePassword = (groupId, fieldId, subGroupIndex = null) => {
    const key =
      subGroupIndex !== null
        ? `${groupId}_${fieldId}_${subGroupIndex}`
        : `${groupId}_${fieldId}`;
    setShowPassword((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    let isValid = true;

    template.forEach((group) => {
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

          if (["First Name", "Last Name"].includes(displayLabel)) {
            const nameRegex = /^[A-Za-z\s'-]+$/;
            if (!nameRegex.test(value)) {
              newErrors[errorKey] = `${displayLabel} can only contain letters, spaces, hyphens, or apostrophes.`;
              isValid = false;
            }
            if (value.length < 2) {
              newErrors[errorKey] = `${displayLabel} must be at least 2 characters.`;
              isValid = false;
            }
          }

          if (displayLabel === "Email Address") {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
              newErrors[errorKey] = "Please enter a valid email address.";
              isValid = false;
            }
          }

          if (displayLabel === "Password") {
            const passwordRegex =
              /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
            if (!passwordRegex.test(value)) {
              newErrors[errorKey] =
                "Password must be at least 8 characters, including uppercase, lowercase, number, and special character.";
              isValid = false;
            }
          }

          if (displayLabel === "Phone Number") {
            const phoneRegex = /^\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})$/;
            if (!phoneRegex.test(value)) {
              newErrors[errorKey] = "Please enter a valid phone number (e.g., (123) 456-7890).";
              isValid = false;
            }
          }

          if (displayLabel === "Zip Code") {
            const zipRegex = /^\d{5}$/;
            if (!zipRegex.test(value)) {
              newErrors[errorKey] = "Zip Code must be exactly 5 digits.";
              isValid = false;
            }
          }
        }

        if (field.type === "number") {
          if (field.is_required && !value) {
            newErrors[errorKey] = `${displayLabel} is required.`;
            isValid = false;
          }
          if (value && isNaN(value)) {
            newErrors[errorKey] = `${displayLabel} must be a number.`;
            isValid = false;
          }
        }

        if (field.type === "date" && value && dayjs(value).isValid()) {
          if (displayLabel === "Date of Birth") {
            const today = dayjs();
            const age = today.diff(value, "year");
            if (age < 18) {
              newErrors[errorKey] = "Employee must be at least 18 years old.";
              isValid = false;
            }
            if (age > 100) {
              newErrors[errorKey] = "Date of Birth seems invalid.";
              isValid = false;
            }
          }
          if (displayLabel === "Start Date") {
            const today = dayjs();
            if (dayjs(value).isAfter(today)) {
              newErrors[errorKey] = "Start Date cannot be in the future.";
              isValid = false;
            }
            const dob = answers[group.id]?.["date_of_birth"];
            if (dob && dayjs(value).diff(dob, "year") < 18) {
              newErrors[errorKey] = "Start Date must be at least 18 years after Date of Birth.";
              isValid = false;
            }
          }
        }

        if (field.type === "file" && value instanceof File) {
          const maxSize = 5 * 1024 * 1024;
          const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
          if (value.size > maxSize) {
            newErrors[errorKey] = `${displayLabel} must be less than 5MB.`;
            isValid = false;
          }
          if (!allowedTypes.includes(value.type)) {
            newErrors[errorKey] = `${displayLabel} must be a JPG, PNG, or PDF file.`;
            isValid = false;
          }
        }

        if ((field.type === "select" || field.type === "radio") && value) {
          if (
            field.options &&
            !field.dynamicOptions &&
            !field.options.includes(value)
          ) {
            newErrors[errorKey] = `Please select a valid option for ${displayLabel}.`;
            isValid = false;
          }
        }

        if (
          (displayLabel === "Job Role" ||
            displayLabel === "Job Title" ||
            displayLabel === "Reports To") &&
          field.dynamicOptions &&
          value
        ) {
          if (
            displayLabel === "Job Role" &&
            jobRoles.length > 0 &&
            !jobRoles.includes(value)
          ) {
            newErrors[errorKey] = "Selected job role is no longer available.";
            isValid = false;
          } else if (displayLabel === "Reports To" && employees.length > 0) {
            const jobRoleField = group.fields.find(
              (f) =>
                f.label === "Job Role" ||
                f.customize_field_label === "Job Title"
            );
            const jobRoleValue = jobRoleField
              ? answers[group.id]?.[jobRoleField.id]
              : "";
            const reportingRole = jobRoleValue
              ? reportingRelationships[jobRoleValue]
              : null;
            const validEmployeeIds = reportingRole
              ? employees
                  .filter((emp) => emp.job_role === reportingRole)
                  .map((emp) => emp.employee_unique_id)
              : [];
            if (value && !validEmployeeIds.includes(value)) {
              newErrors[errorKey] = "Selected employee is not valid for the selected job role.";
              isValid = false;
            }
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
            }

            if (field.type === "number") {
              if (field.is_required && !value) {
                newErrors[errorKey] = `${displayLabel} is required.`;
                isValid = false;
              }
              if (value && isNaN(value)) {
                newErrors[errorKey] = `${displayLabel} must be a number.`;
                isValid = false;
              }
            }

            if (field.type === "file" && value instanceof File) {
              const maxSize = 5 * 1024 * 1024;
              const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
              if (value.size > maxSize) {
                newErrors[errorKey] = `${displayLabel} must be less than 5MB.`;
                isValid = false;
              }
              if (!allowedTypes.includes(value.type)) {
                newErrors[errorKey] = `${displayLabel} must be a JPG, PNG, or PDF file.`;
                isValid = false;
              }
            }
          });
        });
      }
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
      const answersData = {};
      Object.entries(answers).forEach(([groupId, fields]) => {
        answersData[groupId] = {};
        Object.entries(fields).forEach(([fieldKey, value]) => {
          answersData[groupId][fieldKey] = value instanceof File ? null : value;
        });
      });

      // Debug: Log the answers data being sent
      console.log("🔍 DEBUG: AddEmployee - answersData being sent:", answersData);
      console.log("🔍 DEBUG: AddEmployee - employeeUniqueId:", employeeUniqueId);
      console.log("🔍 DEBUG: AddEmployee - templateId:", templateId);

      const formData = new FormData();
      formData.append("template_id", templateId);
      formData.append("employeeUniqueId", employeeUniqueId);
      formData.append("answers", JSON.stringify(answersData));

      const employeeResponse = await axios.post("/employees/addEmployee.json", formData);
      if (!employeeResponse.data.success) {
        throw new Error(employeeResponse.data.message || "Failed to save employee data.");
      }

      const answerId = employeeResponse.data.answer_id;

      const fileFormData = new FormData();
      fileFormData.append("employeeUniqueId", employeeUniqueId);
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
        const fileUploadResponse = await axios.post("/employees/uploadFiles.json", fileFormData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        if (!fileUploadResponse.data.success) {
          throw new Error(
            fileUploadResponse.data.message ||
              "Failed to upload files. Employee data saved, but files are missing."
          );
        }
      }

      setShowProgressModal(false);
      setResultModalProps({
        type: "success",
        message: "Employee added successfully!",
      });
      setShowResultModal(true);
      setAnswers(template.length > 0 ? initializeAnswers(template) : {});
      setErrors({});
      setEmployeeUniqueId(generateUniqueId()); // Reset for next employee
    } catch (err) {
      setShowProgressModal(false);
      console.error("Submit error:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        "Failed to add employee. Please try again.";
      setResultModalProps({
        type: "error",
        message: errorMessage,
      });
      setShowResultModal(true);
    }
  };

  const handleSetupTemplate = () => {
    navigate("/settings/employee-template");
  };

  const renderField = (field, group, subGroupIndex = null) => {
    const key = subGroupIndex !== null ? `${field.id}_${subGroupIndex}` : field.id;
    const fieldValue =
      answers[group.id]?.[key] || (field.type === "checkbox" ? false : "");
    const errorKey = `${group.id}_${key}`;
    const hasError = !!errors[errorKey];
    const displayLabel = field.customize_field_label || field.label;
    const passwordKey =
      subGroupIndex !== null
        ? `${group.id}_${field.id}_${subGroupIndex}`
        : `${group.id}_${field.id}`;
    const isPasswordField =
      field.label === "Password" || field.customize_field_label === "Password";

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
          disabled={
            isReportsTo
              ? loadingEmployees || loadingRelationships
              : loadingJobRoles
          }
        >
          {isReportsTo ? (
            loadingEmployees || loadingRelationships ? (
              <MenuItem disabled>
                <CircularProgress size={20} /> Loading employees...
              </MenuItem>
            ) : filteredEmployees.length > 0 ? (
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
          ) : loadingJobRoles ? (
            <MenuItem disabled>
              <CircularProgress size={20} /> Loading job roles...
            </MenuItem>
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
            rows={field.type === "textarea" ? 3 : 1}
            onChange={(e) =>
              handleChange(group.id, field.id, e.target.value, subGroupIndex)
            }
            sx={{ my: 2 }}
            error={hasError}
            helperText={errors[errorKey]}
            required={field.is_required}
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
            sx={{ my: 2 }}
            error={hasError}
            helperText={errors[errorKey]}
            required={field.is_required}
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
              />
            }
            label={displayLabel}
            sx={{ my: 2 }}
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
              value={fieldValue}
              onChange={(e) =>
                handleChange(group.id, field.id, e.target.value, subGroupIndex)
              }
            >
              {field.options.map((opt, idx) => (
                <FormControlLabel
                  key={idx}
                  value={opt}
                  control={<Radio />}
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
              slotProps={{
                textField: {
                  error: hasError,
                  helperText: errors[errorKey],
                  required: field.is_required,
                },
              }}
            />
          </LocalizationProvider>
        );

      case "file":
        return (
          <TextField
            key={field.id}
            type="file"
            label={displayLabel}
            onChange={(e) =>
              handleChange(group.id, field.id, e.target.files[0], subGroupIndex)
            }
            fullWidth
            sx={{ my: 2 }}
            error={hasError}
            helperText={errors[errorKey]}
            required={field.is_required}
            InputLabelProps={{ shrink: true }}
            inputProps={{ accept: "image/jpeg,image/png,application/pdf" }}
          />
        );

      default:
        return null;
    }
  };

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
        <Typography color="text.primary" sx={{ display: 'flex', alignItems: 'center' }}>
          <GroupIcon sx={{ mr: 0.5 }} fontSize="small" />
          Add Employee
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
            Add Employee
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Create a new employee profile with comprehensive information
          </Typography>
        </Box>
        <IconButton
          onClick={() => navigate("/employee-management/employees")}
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

          <Button
            variant="contained"
            color="primary"
            onClick={handleSubmitInitiate}
          >
            Submit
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
              No Employee Template Found
            </Typography>
            <Typography sx={{ mb: 3 }}>
              You need to set up an employee template before adding an employee.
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
        message="Are you sure you want to submit the employee information?"
      />

      <ProgressModal
        open={showProgressModal}
        message="Submitting employee information..."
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

export default AddEmployee;