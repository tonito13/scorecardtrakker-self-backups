import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  TextField,
  IconButton,
  MenuItem,
  Button,
  Divider,
  Paper,
  Grid,
  FormControlLabel,
  Checkbox,
  CircularProgress,
  Breadcrumbs,
  Link,
  Avatar,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import HomeIcon from "@mui/icons-material/Home";
import GroupIcon from "@mui/icons-material/Group";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import { AxiosInstance } from "../utils/AxiosInstance";
import ConfirmationModal from "./ConfirmationModal";
import ProgressModal from "./ProgressModal";
import SuccessErrorModal from "./SuccessErrorModal";

const fieldTypes = [
  { label: "Short Answer", value: "text" },
  { label: "Paragraph", value: "textarea" },
  { label: "Dropdown", value: "select" },
  { label: "Checkboxes", value: "checkbox" },
  { label: "Multiple Choice", value: "radio" },
  { label: "Date", value: "date" },
  { label: "Number", value: "number" },
  { label: "File Upload", value: "file" },
];

const EmployeeSettings = () => {
  const axios = AxiosInstance();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [templateName, setTemplateName] = useState("");
  const [jobRoles, setJobRoles] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [errors, setErrors] = useState({});
  const [openSaveDialog, setOpenSaveDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(null);
  const [editTemplateId, setEditTemplateId] = useState(null);
  const [hasExistingTemplate, setHasExistingTemplate] = useState(false);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [successErrorModal, setSuccessErrorModal] = useState({
    open: false,
    type: "success",
    message: "",
  });

  // Initialize groups with default groups only if no existing groups are provided
  const initializeGroups = (existingGroups = []) => {
    // Define default groups first
    const defaultGroups = [
      {
        id: Date.now(),
        label: "Personal Information",
        customize_group_label: "Personal Information",
        fields: [
          {
            id: Date.now() + 1,
            label: "Employee ID",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Employee ID",
          },
          {
            id: Date.now() + 2,
            label: "First Name",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "First Name",
          },
          {
            id: Date.now() + 3,
            label: "Middle Name",
            type: "text",
            is_required: false,
            options: [],
            customize_field_label: "Middle Name",
          },
          {
            id: Date.now() + 4,
            label: "Last Name",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Last Name",
          },
          {
            id: Date.now() + 5,
            label: "Date of Birth",
            type: "date",
            is_required: true,
            options: [],
            customize_field_label: "Date of Birth",
          },
          {
            id: Date.now() + 6,
            label: "Birth Place",
            type: "text",
            is_required: false,
            options: [],
            customize_field_label: "Birth Place",
          },
          {
            id: Date.now() + 7,
            label: "Sex",
            type: "select",
            is_required: true,
            options: ["Male", "Female", "Other"],
            customize_field_label: "Sex",
          },
          {
            id: Date.now() + 8,
            label: "Civil Status",
            type: "select",
            is_required: true,
            options: ["Single", "Married", "Divorced", "Widowed"],
            customize_field_label: "Civil Status",
          },
          {
            id: Date.now() + 9,
            label: "Nationality",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Nationality",
          },
          {
            id: Date.now() + 10,
            label: "Blood Type",
            type: "select",
            is_required: false,
            options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
            customize_field_label: "Blood Type",
          },
          {
            id: Date.now() + 11,
            label: "Email Address",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Email Address",
          },
          {
            id: Date.now() + 12,
            label: "Contact Number",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Contact Number",
          },
          {
            id: Date.now() + 13,
            label: "Street No./Lot No., Block No.",
            type: "text",
            is_required: false,
            options: [],
            customize_field_label: "Street No./Lot No., Block No.",
          },
          {
            id: Date.now() + 14,
            label: "Street Name",
            type: "text",
            is_required: false,
            options: [],
            customize_field_label: "Street Name",
          },
          {
            id: Date.now() + 15,
            label: "Barangay",
            type: "text",
            is_required: false,
            options: [],
            customize_field_label: "Barangay",
          },
          {
            id: Date.now() + 16,
            label: "Municipality/City",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Municipality/City",
          },
          {
            id: Date.now() + 17,
            label: "Province",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Province",
          },
          {
            id: Date.now() + 18,
            label: "Zip Code",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Zip Code",
          },
        ],
      },
      {
        id: Date.now() + 100,
        label: "Employment Details",
        customize_group_label: "Employment Details",
        fields: [
          {
            id: Date.now() + 101,
            label: "Job Role",
            type: "select",
            is_required: true,
            options: [],
            customize_field_label: "Job Role",
            dynamicOptions: true,
          },
          {
            id: Date.now() + 102,
            label: "Reports To",
            type: "select",
            is_required: true,
            options: [],
            customize_field_label: "Reports To",
            dynamicOptions: true,
          },
          {
            id: Date.now() + 103,
            label: "Employment Type",
            type: "select",
            is_required: true,
            options: ["Full-Time", "Part-Time", "Contract", "Temporary"],
            customize_field_label: "Employment Type",
          },
          {
            id: Date.now() + 104,
            label: "Department",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Department",
          },
          {
            id: Date.now() + 105,
            label: "Date of Hire",
            type: "date",
            is_required: true,
            options: [],
            customize_field_label: "Date of Hire",
          },
        ],
      },
      {
        id: Date.now() + 200,
        label: "Payroll Details",
        customize_group_label: "Payroll Details",
        fields: [
          {
            id: Date.now() + 201,
            label: "Monthly Salary",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Monthly Salary",
          },
          {
            id: Date.now() + 202,
            label: "Pay Frequency",
            type: "select",
            is_required: true,
            options: ["Weekly", "Bi-Weekly", "Monthly"],
            customize_field_label: "Pay Frequency",
          },
          {
            id: Date.now() + 203,
            label: "Payment Mode",
            type: "select",
            is_required: true,
            options: ["Bank Transfer", "Cash", "Check"],
            customize_field_label: "Payment Mode",
          },
          {
            id: Date.now() + 204,
            label: "Bank Account Number",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Bank Account Number",
          },
          {
            id: Date.now() + 205,
            label: "Tax Status",
            type: "select",
            is_required: true,
            options: ["Single", "Married", "Head of Household"],
            customize_field_label: "Tax Status",
          },
        ],
      },
      {
        id: Date.now() + 300,
        label: "Statutory Deductions",
        customize_group_label: "Statutory Deductions",
        fields: [
          {
            id: Date.now() + 301,
            label: "SSS Number",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "SSS Number",
          },
          {
            id: Date.now() + 302,
            label: "PhilHealth Number",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "PhilHealth Number",
          },
          {
            id: Date.now() + 303,
            label: "Pag-IBIG Number",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Pag-IBIG Number",
          },
          {
            id: Date.now() + 304,
            label: "TIN (Tax Identification Number)",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "TIN (Tax Identification Number)",
          },
          {
            id: Date.now() + 305,
            label: "SSS Contribution",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "SSS Contribution",
          },
          {
            id: Date.now() + 306,
            label: "PhilHealth Contribution",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "PhilHealth Contribution",
          },
          {
            id: Date.now() + 307,
            label: "Pag-IBIG Contribution",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Pag-IBIG Contribution",
          },
          {
            id: Date.now() + 308,
            label: "Income Tax Deduction",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Income Tax Deduction",
          },
        ],
      },
      {
        id: Date.now() + 400,
        label: "Attendance & Leave Information",
        customize_group_label: "Attendance & Leave Information",
        fields: [
          {
            id: Date.now() + 401,
            label: "Work Hours",
            type: "text",
            is_required: false,
            options: [],
            customize_field_label: "Work Hours",
          },
        ],
        subGroups: [
          {
            id: Date.now() + 402,
            label: "Leave Type 1",
            customize_group_label: "Leave Type 1",
            fields: [
              {
                id: Date.now() + 403,
                label: "Leave Type",
                type: "text",
                is_required: true,
                options: [],
                customize_field_label: "Leave Type",
              },
              {
                id: Date.now() + 404,
                label: "Balance",
                type: "text",
                is_required: true,
                options: [],
                customize_field_label: "Balance",
              },
            ],
          },
        ],
      },
      {
        id: Date.now() + 500,
        label: "System & Access",
        customize_group_label: "System & Access",
        fields: [
          {
            id: Date.now() + 501,
            label: "Role",
            type: "select",
            is_required: true,
            options: ["Admin", "User", "Manager"],
            customize_field_label: "Role",
          },
          {
            id: Date.now() + 502,
            label: "Username",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Username",
          },
          {
            id: Date.now() + 503,
            label: "Password",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Password",
          },
          {
            id: Date.now() + 504,
            label: "System Access Enabled",
            type: "checkbox",
            is_required: false,
            options: [],
            customize_field_label: "System Access Enabled",
          },
        ],
      },
      {
        id: Date.now() + 600,
        label: "Emergency Contact Details",
        customize_group_label: "Emergency Contact Details",
        fields: [],
        subGroups: [
          {
            id: Date.now() + 601,
            label: "Emergency Contact 1",
            customize_group_label: "Emergency Contact 1",
            fields: [
              {
                id: Date.now() + 602,
                label: "Emergency Contact Name",
                type: "text",
                is_required: true,
                options: [],
                customize_field_label: "Emergency Contact Name",
              },
              {
                id: Date.now() + 603,
                label: "Relationship",
                type: "text",
                is_required: true,
                options: [],
                customize_field_label: "Relationship",
              },
              {
                id: Date.now() + 604,
                label: "Contact Number",
                type: "text",
                is_required: true,
                options: [],
                customize_field_label: "Contact Number",
              },
              {
                id: Date.now() + 605,
                label: "Address",
                type: "text",
                is_required: false,
                options: [],
                customize_field_label: "Address",
              },
            ],
          },
        ],
      },
      {
        id: Date.now() + 700,
        label: "Documents & Attachments",
        customize_group_label: "Documents & Attachments",
        fields: [
          {
            id: Date.now() + 701,
            label: "Upload ID Proofs",
            type: "file",
            is_required: false,
            options: [],
            customize_field_label: "Upload ID Proofs",
          },
          {
            id: Date.now() + 702,
            label: "Upload Employment Contract",
            type: "file",
            is_required: false,
            options: [],
            customize_field_label: "Upload Employment Contract",
          },
          {
            id: Date.now() + 703,
            label: "Upload Resume",
            type: "file",
            is_required: false,
            options: [],
            customize_field_label: "Upload Resume",
          },
          {
            id: Date.now() + 704,
            label: "Upload Employee Image",
            type: "file",
            is_required: false,
            options: [],
            customize_field_label: "Upload Employee Image",
          },
        ],
      },
    ];

    if (existingGroups.length > 0) {
      // Merge existing groups with default groups, ensuring essential sub-groups have proper fields
      return existingGroups.map((existingGroup) => {
        const defaultGroup = defaultGroups.find(dg => dg.label === existingGroup.label);
        
        if (defaultGroup) {
          // Merge with default structure
          const mergedGroup = {
            ...existingGroup,
            customize_group_label: existingGroup.customize_group_label || existingGroup.label,
            fields: existingGroup.fields.map((field) => ({
              ...field,
              customize_field_label: field.customize_field_label || field.label,
            })),
          };
          
          // Handle sub-groups with special attention to Attendance & Leave Information
          if (existingGroup.subGroups) {
            mergedGroup.subGroups = existingGroup.subGroups.map((existingSubGroup) => {
              const subGroup = {
                ...existingSubGroup,
                customize_group_label: existingSubGroup.customize_group_label || existingSubGroup.label,
                fields: existingSubGroup.fields.map((field) => ({
                  ...field,
                  customize_field_label: field.customize_field_label || field.label,
                })),
              };
              
              // Fix empty sub-groups by ensuring they have proper fields
              if (existingGroup.label === "Attendance & Leave Information" && 
                  (!subGroup.fields || subGroup.fields.length === 0)) {
                subGroup.fields = [
                  {
                    id: Date.now() + Math.random(),
                    label: "Leave Type",
                    type: "text",
                    is_required: true,
                    options: [],
                    customize_field_label: "Leave Type",
                  },
                  {
                    id: Date.now() + Math.random(),
                    label: "Balance",
                    type: "text",
                    is_required: true,
                    options: [],
                    customize_field_label: "Balance",
                  },
                ];
              }
              
              return subGroup;
            });
          } else if (defaultGroup.subGroups) {
            // Use default sub-groups if existing group has none
            mergedGroup.subGroups = defaultGroup.subGroups;
          }
          
          return mergedGroup;
        } else {
          // For groups not in default, just ensure proper field labels
          return {
            ...existingGroup,
            customize_group_label: existingGroup.customize_group_label || existingGroup.label,
            fields: existingGroup.fields.map((field) => ({
              ...field,
              customize_field_label: field.customize_field_label || field.label,
            })),
            subGroups: existingGroup.subGroups?.map((subGroup) => ({
              ...subGroup,
              customize_group_label: subGroup.customize_group_label || subGroup.label,
              fields: subGroup.fields.map((field) => ({
                ...field,
                customize_field_label: field.customize_field_label || field.label,
              })),
            })) || [],
          };
        }
      });
    }

    // Use default groups when no template exists
    return defaultGroups;
  };

  // Validate template structure
  const validateTemplateStructure = (template) => {
    if (!template || !Array.isArray(template)) return false;
    return template.every((group) => {
      if (!group.id || !group.label || !Array.isArray(group.fields))
        return false;
      if (group.subGroups && !Array.isArray(group.subGroups)) return false;
      return (
        group.fields.every((field) => field.id && field.label && field.type) &&
        (!group.subGroups ||
          group.subGroups.every(
            (subGroup) =>
              subGroup.id &&
              subGroup.label &&
              Array.isArray(subGroup.fields) &&
              subGroup.fields.every(
                (field) => field.id && field.label && field.type
              )
          ))
      );
    });
  };

  // Fetch template and job roles on component mount
  useEffect(() => {
    fetchTemplate();
    fetchJobRoles();
    fetchEmployees();
  }, []);

  const fetchTemplate = async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        "/employee-templates/getEmployeeTemplateFields.json"
      );
      if (!res.data.success) {
        throw new Error(res.data.message || "Failed to fetch template");
      }
      const fetchedTemplates = res.data.data;
      if (fetchedTemplates.length > 0) {
        const existingTemplate = fetchedTemplates[0]; // Use the first template
        if (!validateTemplateStructure(existingTemplate.structure)) {
          throw new Error("Invalid template structure");
        }
        setTemplateName(existingTemplate.name);
        setGroups(initializeGroups(existingTemplate.structure)); // Use database groups directly
        setEditTemplateId(existingTemplate.id);
        setHasExistingTemplate(true);
      } else {
        setGroups(initializeGroups([])); // Use default groups
        setHasExistingTemplate(false);
      }
    } catch (err) {
      console.error("Fetch template error:", err);
      setGroups(initializeGroups([])); // Use default groups on error
      setHasExistingTemplate(false);
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: err.message || "Failed to fetch template. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchJobRoles = async () => {
    try {
      const res = await axios.get("/job-roles/getJobRoles.json");
      if (!res.data.success) {
        throw new Error(res.data.message || "Failed to fetch job roles");
      }
      setJobRoles(res.data.data || []);
    } catch (err) {
      console.error("Fetch job roles error:", err);
      setJobRoles([]);
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: err.message || "Failed to fetch job roles. Please try again.",
      });
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await axios.get("/employees/getEmployees.json");
      if (!res.data.success) {
        throw new Error(res.data.message || "Failed to fetch employees");
      }
      setEmployees(res.data.data || []);
    } catch (err) {
      console.error("Fetch employees error:", err);
      setEmployees([]);
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: err.message || "Failed to fetch employees. Please try again.",
      });
    }
  };


  const handleAddGroup = () => {
    const newGroup = {
      id: Date.now(),
      label: "",
      customize_group_label: "",
      fields: [],
    };
    setGroups([...groups, newGroup]);
  };

  const handleDeleteGroup = (groupIndex) => {
    if (groups[groupIndex].label === "Personal Information") {
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: "The Personal Information group cannot be deleted.",
      });
      setOpenDeleteDialog(null);
      return;
    }
    const updatedGroups = groups.filter((_, i) => i !== groupIndex);
    setGroups(updatedGroups);
    setOpenDeleteDialog(null);
  };

  const handleGroupLabelChange = (groupIndex, value) => {
    const updated = [...groups];
    updated[groupIndex].customize_group_label = value;
    setGroups(updated);
    validateField(groupIndex);
  };

  const handleAddField = (groupIndex, subGroupIndex = null) => {
    const updated = [...groups];
    const newField = {
      id: Date.now(),
      label: "",
      type: "text",
      is_required: false,
      options: [],
      customize_field_label: "",
    };
    if (subGroupIndex !== null) {
      updated[groupIndex].subGroups[subGroupIndex].fields.push(newField);
    } else {
      updated[groupIndex].fields.push(newField);
    }
    setGroups(updated);
  };

  const handleFieldChange = (
    groupIndex,
    fieldIndex,
    key,
    value,
    subGroupIndex = null
  ) => {
    const updated = [...groups];
    let field;

    if (subGroupIndex !== null) {
      field = updated[groupIndex].subGroups[subGroupIndex].fields[fieldIndex];
    } else {
      field = updated[groupIndex].fields[fieldIndex];
    }

    if (key === "label") {
      field.customize_field_label = value;
    } else {
      field[key] = value;
    }

    if (
      key === "type" &&
      ["select", "checkbox", "radio"].includes(value) &&
      !field.options.length
    ) {
      field.options = [""];
    } else if (
      key === "type" &&
      !["select", "checkbox", "radio"].includes(value)
    ) {
      field.options = [];
    }

    setGroups(updated);
    validateField(groupIndex, fieldIndex, subGroupIndex);
  };

  const handleOptionChange = (
  groupIndex,
  fieldIndex,
  optionIndex,
  value,
  subGroupIndex = null
) => {
  const updated = [...groups];
  let field;

  if (subGroupIndex !== null) {
    field = updated[groupIndex].subGroups[subGroupIndex].fields[fieldIndex];
  } else {
    field = updated[groupIndex].fields[fieldIndex];
    if (
      (field.label === "Job Role" || field.label === "Reports To") &&
      groups[groupIndex].label === "Employment Details"
    ) {
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: `${field.label} options are fetched dynamically in the employee form.`,
      });
      return;
    }
  }

  field.options[optionIndex] = value;
  setGroups(updated);
  validateField(groupIndex, fieldIndex, subGroupIndex);
};

const handleAddOption = (groupIndex, fieldIndex, subGroupIndex = null) => {
  const updated = [...groups];
  let field;

  if (subGroupIndex !== null) {
    field = updated[groupIndex].subGroups[subGroupIndex].fields[fieldIndex];
  } else {
    field = updated[groupIndex].fields[fieldIndex];
    if (
      (field.label === "Job Role" || field.label === "Reports To") &&
      groups[groupIndex].label === "Employment Details"
    ) {
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: `${field.label} options are fetched dynamically in the employee form.`,
      });
      return;
    }
  }

  field.options.push("");
  setGroups(updated);
};

  const handleRemoveField = (groupIndex, fieldIndex, subGroupIndex = null) => {
  const updated = [...groups];
  let field;

  if (subGroupIndex !== null) {
    field = updated[groupIndex].subGroups[subGroupIndex].fields[fieldIndex];
    if (["Leave Type", "Balance"].includes(field.label)) {
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: `The ${field.label} field cannot be deleted.`,
      });
      return;
    }
  } else {
    field = updated[groupIndex].fields[fieldIndex];
    if (
      [
        "Employee ID",
        "First Name",
        "Middle Name",
        "Last Name",
        "Job Role",
        "Reports To", // Added "Reports To" to protected fields
        "Upload ID Proofs",
        "Upload Employment Contract",
        "Upload Resume",
        "Upload Employee Image",
        "Username",
        "Password",
      ].includes(field.label)
    ) {
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: `The ${field.label} field cannot be deleted.`,
      });
      return;
    }
  }

  if (subGroupIndex !== null) {
    updated[groupIndex].subGroups[subGroupIndex].fields = updated[
      groupIndex
    ].subGroups[subGroupIndex].fields.filter((_, i) => i !== fieldIndex);
  } else {
    updated[groupIndex].fields = updated[groupIndex].fields.filter(
      (_, i) => i !== fieldIndex
    );
  }
  setGroups(updated);
};

  const handleAddLeaveType = (groupIndex) => {
    const updated = [...groups];
    const subGroupCount = updated[groupIndex].subGroups?.length || 0;
    updated[groupIndex].subGroups = updated[groupIndex].subGroups || [];
    updated[groupIndex].subGroups.push({
      id: Date.now(),
      label: `Leave Type ${subGroupCount + 1}`,
      customize_group_label: `Leave Type ${subGroupCount + 1}`,
      fields: [
        {
          id: Date.now() + 1,
          label: "Leave Type",
          type: "text",
          is_required: true,
          options: [],
          customize_field_label: "Leave Type",
        },
        {
          id: Date.now() + 2,
          label: "Balance",
          type: "text",
          is_required: true,
          options: [],
          customize_field_label: "Balance",
        },
      ],
    });
    setGroups(updated);
  };

  const handleDeleteLeaveType = (groupIndex, subGroupIndex) => {
    const updated = [...groups];
    updated[groupIndex].subGroups = updated[groupIndex].subGroups.filter(
      (_, i) => i !== subGroupIndex
    );
    setGroups(updated);
  };

  const handleAddEmergencyContact = (groupIndex) => {
    const updated = [...groups];
    const subGroupCount = updated[groupIndex].subGroups?.length || 0;
    updated[groupIndex].subGroups = updated[groupIndex].subGroups || [];
    updated[groupIndex].subGroups.push({
      id: Date.now(),
      label: `Emergency Contact ${subGroupCount + 1}`,
      customize_group_label: `Emergency Contact ${subGroupCount + 1}`,
      fields: [
        {
          id: Date.now() + 1,
          label: "Emergency Contact Name",
          type: "text",
          is_required: true,
          options: [],
          customize_field_label: "Emergency Contact Name",
        },
        {
          id: Date.now() + 2,
          label: "Relationship",
          type: "text",
          is_required: true,
          options: [],
          customize_field_label: "Relationship",
        },
        {
          id: Date.now() + 3,
          label: "Contact Number",
          type: "text",
          is_required: true,
          options: [],
          customize_field_label: "Contact Number",
        },
        {
          id: Date.now() + 4,
          label: "Address",
          type: "text",
          is_required: false,
          options: [],
          customize_field_label: "Address",
        },
      ],
    });
    setGroups(updated);
  };

  const handleDeleteEmergencyContact = (groupIndex, subGroupIndex) => {
    const updated = [...groups];
    updated[groupIndex].subGroups = updated[groupIndex].subGroups.filter(
      (_, i) => i !== subGroupIndex
    );
    setGroups(updated);
  };

  const handleAddBenefit = (groupIndex) => {
    const updated = [...groups];
    const subGroupCount = updated[groupIndex].subGroups?.length || 0;
    updated[groupIndex].subGroups = updated[groupIndex].subGroups || [];
    updated[groupIndex].subGroups.push({
      id: Date.now(),
      label: `Benefit ${subGroupCount + 1}`,
      customize_group_label: `Benefit ${subGroupCount + 1}`,
      fields: [
        {
          id: Date.now() + 1,
          label: "Benefit Type",
          type: "text",
          is_required: true,
          options: [],
          customize_field_label: "Benefit Type",
        },
        {
          id: Date.now() + 2,
          label: "Amount",
          type: "text",
          is_required: true,
          options: [],
          customize_field_label: "Amount",
        },
      ],
    });
    setGroups(updated);
  };

  const handleDeleteBenefit = (groupIndex, subGroupIndex) => {
    const updated = [...groups];
    updated[groupIndex].subGroups = updated[groupIndex].subGroups.filter(
      (_, i) => i !== subGroupIndex
    );
    setGroups(updated);
  };

  const validateForm = () => {
    const newErrors = {};
    groups.forEach((group, groupIndex) => {
      if (!group.customize_group_label.trim()) {
        newErrors[`group_${groupIndex}`] = "Group label is required.";
      }
      group.fields.forEach((field, fieldIndex) => {
        if (!field.customize_field_label.trim()) {
          newErrors[`field_${groupIndex}_${fieldIndex}`] =
            "Field label is required.";
        }
        if (
          ["select", "checkbox", "radio"].includes(field.type) &&
          field.label !== "Job Role" &&
          (!field.options || field.options.some((opt) => !opt.trim()))
        ) {
          newErrors[`options_${groupIndex}_${fieldIndex}`] =
            "All options must be filled.";
        }
      });
      if (group.subGroups) {
        group.subGroups.forEach((subGroup, subGroupIndex) => {
          if (!subGroup.customize_group_label.trim()) {
            newErrors[`subGroup_${groupIndex}_${subGroupIndex}`] =
              "Sub-group label is required.";
          }
          subGroup.fields.forEach((field, fieldIndex) => {
            if (!field.customize_field_label.trim()) {
              newErrors[
                `subField_${groupIndex}_${subGroupIndex}_${fieldIndex}`
              ] = "Field label is required.";
            }
            if (
              ["select", "checkbox", "radio"].includes(field.type) &&
              (!field.options || field.options.some((opt) => !opt.trim()))
            ) {
              newErrors[
                `subOptions_${groupIndex}_${subGroupIndex}_${fieldIndex}`
              ] = "All options must be filled.";
            }
          });
        });
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateField = (
    groupIndex,
    fieldIndex = null,
    subGroupIndex = null
  ) => {
    const newErrors = { ...errors };
    if (!groups[groupIndex].customize_group_label.trim()) {
      newErrors[`group_${groupIndex}`] = "Group label is required.";
    } else {
      delete newErrors[`group_${groupIndex}`];
    }

    if (subGroupIndex !== null && fieldIndex !== null) {
      const subGroup = groups[groupIndex].subGroups[subGroupIndex];
      if (!subGroup.customize_group_label.trim()) {
        newErrors[`subGroup_${groupIndex}_${subGroupIndex}`] =
          "Sub-group label is required.";
      } else {
        delete newErrors[`subGroup_${groupIndex}_${subGroupIndex}`];
      }
      const field = subGroup.fields[fieldIndex];
      if (!field.customize_field_label.trim()) {
        newErrors[`subField_${groupIndex}_${subGroupIndex}_${fieldIndex}`] =
          "Field label is required.";
      } else {
        delete newErrors[
          `subField_${groupIndex}_${subGroupIndex}_${fieldIndex}`
        ];
      }
      if (
        ["select", "checkbox", "radio"].includes(field.type) &&
        (!field.options || field.options.some((opt) => !opt.trim()))
      ) {
        newErrors[`subOptions_${groupIndex}_${subGroupIndex}_${fieldIndex}`] =
          "All options must be filled.";
      } else {
        delete newErrors[
          `subOptions_${groupIndex}_${subGroupIndex}_${fieldIndex}`
        ];
      }
    } else if (fieldIndex !== null) {
      const field = groups[groupIndex].fields[fieldIndex];
      if (!field.customize_field_label.trim()) {
        newErrors[`field_${groupIndex}_${fieldIndex}`] =
          "Field label is required.";
      } else {
        delete newErrors[`field_${groupIndex}_${fieldIndex}`];
      }
      if (
        ["select", "checkbox", "radio"].includes(field.type) &&
        field.label !== "Job Role" &&
        (!field.options || field.options.some((opt) => !opt.trim()))
      ) {
        newErrors[`options_${groupIndex}_${fieldIndex}`] =
          "All options must be filled.";
      } else {
        delete newErrors[`options_${groupIndex}_${fieldIndex}`];
      }
    }
    setErrors(newErrors);
  };

  const handleSaveTemplate = async () => {
    if (!validateForm()) return;
    setProgressModalOpen(true);
    try {
      const endpoint = editTemplateId
        ? "/employee-templates/updateTemplate.json"
        : "/employee-templates/createTemplate.json";
      const data = {
        name: 'employee',
        structure: groups,
      };
      if (editTemplateId) {
        data.id = editTemplateId;
      }

      const res = await axios.post(endpoint, data);
      if (!res.data.success) {
        throw new Error(res.data.message || "Failed to save template");
      }

      setProgressModalOpen(false);
      setOpenSaveDialog(false);
      setSuccessErrorModal({
        open: true,
        type: "success",
        message: editTemplateId
          ? "Template updated successfully!"
          : "Template saved successfully!",
      });
      if (!editTemplateId) {
        setTemplateName("");
        setGroups(initializeGroups([]));
        setEditTemplateId(null);
        setHasExistingTemplate(false);
      }
      await fetchTemplate();
    } catch (err) {
      console.error("Save error:", err);
      setProgressModalOpen(false);
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: err.message || "Failed to save template. Please try again.",
      });
    }
  };

  const handleSaveConfirm = () => {
    setOpenSaveDialog(false);
    handleSaveTemplate();
  };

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
          Employee Template Settings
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
        <Box>
          <Typography variant="h4" fontWeight="bold" color="primary.main">
            Employee Template Settings
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Customize your employee template by organizing fields into groups. Add, edit, or remove fields and groups as needed.
          </Typography>
        </Box>
      </Box>

      <Box sx={{ mt: 4 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
            <CircularProgress />
            <Typography color="textSecondary" sx={{ p: 2 }}>
              Loading template...
            </Typography>
          </Box>
        ) : (
          <>
            {groups.map((group, groupIndex) => (
              <Paper key={group.id} sx={{ p: 3, borderRadius: 2, mb: 3 }} elevation={3}>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <TextField
                    label="Group Title"
                    value={group.customize_group_label}
                    onChange={(e) => handleGroupLabelChange(groupIndex, e.target.value)}
                    sx={{ flexGrow: 1 }}
                    error={!!errors[`group_${groupIndex}`]}
                    helperText={errors[`group_${groupIndex}`]}
                  />
                  <IconButton
                    color="error"
                    onClick={() => setOpenDeleteDialog(groupIndex)}
                    disabled={["Personal Information", "Employment Details", "Emergency Contact Details", "Attendance & Leave Information"].includes(group.label)}
                    sx={{ ml: 2 }}
                  >
                    <DeleteIcon />
                  </IconButton>
                </Box>

                {group.fields.map((field, fieldIndex) => (
                  <Box key={field.id} sx={{ mb: 3 }}>
                    <Grid container spacing={2} alignItems="center">
                      <Grid item xs={4}>
                        <TextField
                          label="Field Label"
                          fullWidth
                          value={field.customize_field_label}
                          onChange={(e) =>
                            handleFieldChange(
                              groupIndex,
                              fieldIndex,
                              "label",
                              e.target.value
                            )
                          }
                          error={!!errors[`field_${groupIndex}_${fieldIndex}`]}
                          helperText={errors[`field_${groupIndex}_${fieldIndex}`]}
                        />
                      </Grid>
                      <Grid item xs={4}>
                        <TextField
                          select
                          label="Field Type"
                          fullWidth
                          value={field.type}
                          onChange={(e) =>
                            handleFieldChange(
                              groupIndex,
                              fieldIndex,
                              "type",
                              e.target.value
                            )
                          }
                          disabled={
                            (field.label === "Job Role" ||
                              field.label === "Reports To") &&
                            group.label === "Employment Details"
                          }
                        >
                          {fieldTypes.map((type) => (
                            <MenuItem
                              key={type.value}
                              value={type.value}
                              disabled={
                                (field.label === "Job Role" ||
                                  field.label === "Reports To") &&
                                group.label === "Employment Details" &&
                                type.value !== "select"
                              }
                            >
                              {type.label}
                            </MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                      <Grid item xs={3}>
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={field.is_required}
                              onChange={(e) =>
                                handleFieldChange(
                                  groupIndex,
                                  fieldIndex,
                                  "is_required",
                                  e.target.checked
                                )
                              }
                              disabled={[
                                "Employee ID",
                                "First Name",
                                "Last Name",
                                "Job Role",
                                "Reports To",
                                "Username",
                                "Password",
                              ].includes(field.label)}
                            />
                          }
                          label="Required"
                        />
                      </Grid>
                      <Grid item xs={1}>
                        <IconButton
                          color="error"
                          onClick={() =>
                            handleRemoveField(groupIndex, fieldIndex)
                          }
                          disabled={[
                            "Employee ID",
                            "First Name",
                            "Middle Name",
                            "Last Name",
                            "Job Role",
                            "Reports To",
                            "Upload ID Proofs",
                            "Upload Employment Contract",
                            "Upload Resume",
                            "Upload Employee Image",
                            "Username",
                            "Password",
                          ].includes(field.label)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Grid>
                    </Grid>

                    {["select", "checkbox", "radio"].includes(field.type) &&
                      field.label !== "Job Role" &&
                      field.label !== "Reports To" && (
                        <Box sx={{ mt: 1, ml: 1 }}>
                          <Typography variant="subtitle2" color="textSecondary">
                            Options:
                          </Typography>
                          {field.options.map((option, optIndex) => (
                            <TextField
                              key={optIndex}
                              label={`Option ${optIndex + 1}`}
                              value={option}
                              onChange={(e) =>
                                handleOptionChange(
                                  groupIndex,
                                  fieldIndex,
                                  optIndex,
                                  e.target.value
                                )
                              }
                              sx={{ mr: 1, mt: 1, width: 200 }}
                              error={!!errors[`options_${groupIndex}_${fieldIndex}`]}
                              helperText={errors[`options_${groupIndex}_${fieldIndex}`]}
                            />
                          ))}
                          <Button
                            size="small"
                            onClick={() => handleAddOption(groupIndex, fieldIndex)}
                            color="secondary"
                          >
                            Add Option
                          </Button>
                        </Box>
                      )}
                  </Box>
                ))}

                {/* Add Field button after main fields */}
                <Box sx={{ display: 'flex', justifyContent: 'flex-start', mt: 2, mb: 2 }}>
                  <Button
                    onClick={() => handleAddField(groupIndex)}
                    startIcon={<AddCircleIcon />}
                    color="secondary"
                    variant="outlined"
                    disabled={["Emergency Contact Details"].includes(group.label)}
                    sx={{ 
                      minWidth: '140px',
                      '&:hover': { 
                        backgroundColor: 'secondary.light',
                        transform: 'translateY(-1px)',
                      }
                    }}
                  >
                    Add Field
                  </Button>
                </Box>

                {/* Render sub-groups */}
                {group.subGroups?.map((subGroup, subGroupIndex) => (
                  <Box
                    key={subGroup.id}
                    sx={{ 
                      ml: 2, 
                      mb: 2, 
                      borderLeft: "2px solid #ccc", 
                      pl: 2,
                      bgcolor: 'grey.50',
                      borderRadius: 1,
                      p: 2
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                      <TextField
                        label="Sub-Group Title"
                        value={subGroup.customize_group_label}
                        onChange={(e) => {
                          const updated = [...groups];
                          updated[groupIndex].subGroups[subGroupIndex].customize_group_label = e.target.value;
                          setGroups(updated);
                          validateField(groupIndex, null, subGroupIndex);
                        }}
                        sx={{ flexGrow: 1 }}
                        error={!!errors[`subGroup_${groupIndex}_${subGroupIndex}`]}
                        helperText={errors[`subGroup_${groupIndex}_${subGroupIndex}`]}
                      />
                      <IconButton
                        color="error"
                        onClick={() => {
                          if (group.label === "Attendance & Leave Information") {
                            handleDeleteLeaveType(groupIndex, subGroupIndex);
                          } else if (group.label === "Emergency Contact Details") {
                            handleDeleteEmergencyContact(groupIndex, subGroupIndex);
                          } else if (group.label === "Benefits & Compensation") {
                            handleDeleteBenefit(groupIndex, subGroupIndex);
                          }
                        }}
                        sx={{ ml: 2 }}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Box>

                    {subGroup.fields.map((field, fieldIndex) => (
                      <Box key={field.id} sx={{ mb: 3 }}>
                        <Grid container spacing={2} alignItems="center">
                          <Grid item xs={4}>
                            <TextField
                              label="Field Label"
                              fullWidth
                              value={field.customize_field_label}
                              onChange={(e) =>
                                handleFieldChange(
                                  groupIndex,
                                  fieldIndex,
                                  "label",
                                  e.target.value,
                                  subGroupIndex
                                )
                              }
                              error={!!errors[`subField_${groupIndex}_${subGroupIndex}_${fieldIndex}`]}
                              helperText={errors[`subField_${groupIndex}_${subGroupIndex}_${fieldIndex}`]}
                            />
                          </Grid>
                          <Grid item xs={4}>
                            <TextField
                              select
                              label="Field Type"
                              fullWidth
                              value={field.type}
                              onChange={(e) =>
                                handleFieldChange(
                                  groupIndex,
                                  fieldIndex,
                                  "type",
                                  e.target.value,
                                  subGroupIndex
                                )
                              }
                            >
                              {fieldTypes.map((type) => (
                                <MenuItem key={type.value} value={type.value}>
                                  {type.label}
                                </MenuItem>
                              ))}
                            </TextField>
                          </Grid>
                          <Grid item xs={3}>
                            <FormControlLabel
                              control={
                                <Checkbox
                                  checked={field.is_required}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      groupIndex,
                                      fieldIndex,
                                      "is_required",
                                      e.target.checked,
                                      subGroupIndex
                                    )
                                  }
                                  disabled={["Leave Type", "Balance", "Benefit Type", "Amount"].includes(field.label)}
                                />
                              }
                              label="Required"
                            />
                          </Grid>
                          <Grid item xs={1}>
                            <IconButton
                              color="error"
                              onClick={() =>
                                handleRemoveField(groupIndex, fieldIndex, subGroupIndex)
                              }
                              disabled={["Leave Type", "Balance", "Emergency Contact Name", "Relationship", "Contact Number", "Benefit Type", "Amount"].includes(field.label)}
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Grid>
                        </Grid>

                        {["select", "checkbox", "radio"].includes(field.type) && (
                          <Box sx={{ mt: 1, ml: 1 }}>
                            <Typography variant="subtitle2" color="textSecondary">
                              Options:
                            </Typography>
                            {field.options.map((option, optIndex) => (
                              <TextField
                                key={optIndex}
                                label={`Option ${optIndex + 1}`}
                                value={option}
                                onChange={(e) =>
                                  handleOptionChange(
                                    groupIndex,
                                    fieldIndex,
                                    optIndex,
                                    e.target.value,
                                    subGroupIndex
                                  )
                                }
                                sx={{ mr: 1, mt: 1, width: 200 }}
                                error={!!errors[`subOptions_${groupIndex}_${subGroupIndex}_${fieldIndex}`]}
                                helperText={errors[`subOptions_${groupIndex}_${subGroupIndex}_${fieldIndex}`]}
                              />
                            ))}
                            <Button
                              size="small"
                              onClick={() => handleAddOption(groupIndex, fieldIndex, subGroupIndex)}
                              color="secondary"
                            >
                              Add Option
                            </Button>
                          </Box>
                        )}
                      </Box>
                    ))}

                    {/* Sub-group Add Field button at bottom */}
                    <Box sx={{ display: 'flex', justifyContent: 'flex-start', mt: 2 }}>
                      <Button
                        onClick={() => handleAddField(groupIndex, subGroupIndex)}
                        startIcon={<AddCircleIcon />}
                        color="secondary"
                        variant="outlined"
                        size="small"
                        sx={{ 
                          minWidth: '120px',
                          '&:hover': { 
                            backgroundColor: 'secondary.light',
                            transform: 'translateY(-1px)',
                          }
                        }}
                      >
                        Add Field
                      </Button>
                    </Box>
                  </Box>
                ))}

                {/* Group-specific buttons moved to bottom */}
                {(group.label === "Emergency Contact Details" || 
                  group.label === "Attendance & Leave Information" || 
                  group.label === "Benefits & Compensation") && (
                  <Box sx={{ display: 'flex', justifyContent: 'flex-start', gap: 2, mt: 2 }}>
                    {group.label === "Emergency Contact Details" && (
                      <Button
                        onClick={() => handleAddEmergencyContact(groupIndex)}
                        startIcon={<AddCircleIcon />}
                        color="secondary"
                        variant="outlined"
                        sx={{ 
                          minWidth: '180px',
                          '&:hover': { 
                            backgroundColor: 'secondary.light',
                            transform: 'translateY(-1px)',
                          }
                        }}
                      >
                        Add Emergency Contact
                      </Button>
                    )}
                    {group.label === "Attendance & Leave Information" && (
                      <Button
                        onClick={() => handleAddLeaveType(groupIndex)}
                        startIcon={<AddCircleIcon />}
                        color="secondary"
                        variant="outlined"
                        sx={{ 
                          minWidth: '140px',
                          '&:hover': { 
                            backgroundColor: 'secondary.light',
                            transform: 'translateY(-1px)',
                          }
                        }}
                      >
                        Add Leave Type
                      </Button>
                    )}
                    {group.label === "Benefits & Compensation" && (
                      <Button
                        onClick={() => handleAddBenefit(groupIndex)}
                        startIcon={<AddCircleIcon />}
                        color="secondary"
                        variant="outlined"
                        sx={{ 
                          minWidth: '140px',
                          '&:hover': { 
                            backgroundColor: 'secondary.light',
                            transform: 'translateY(-1px)',
                          }
                        }}
                      >
                        Add Benefit
                      </Button>
                    )}
                  </Box>
                )}
              </Paper>
            ))}

            <Paper sx={{ p: 3, borderRadius: 2 }} elevation={3}>
              <Box sx={{ display: "flex", gap: 2 }}>
                <Button
                  variant="outlined"
                  onClick={handleAddGroup}
                  startIcon={<AddCircleIcon />}
                  color="primary"
                  disabled={groups.length === 0 && hasExistingTemplate}
                >
                  Add Group
                </Button>
                <Button
                  variant="contained"
                  onClick={() => setOpenSaveDialog(true)}
                  color="secondary"
                  disabled={hasExistingTemplate && !editTemplateId}
                >
                  {editTemplateId ? "Update Template" : "Save Template"}
                </Button>
              </Box>
            </Paper>
          </>
        )}
        <ConfirmationModal
          open={openSaveDialog}
          onClose={() => setOpenSaveDialog(false)}
          onConfirm={handleSaveConfirm}
          title={editTemplateId ? "Update Employee Template" : "Save Employee Template"}
          message={`Are you sure you want to ${editTemplateId ? 'update' : 'save'} this employee template? 
This action will ${editTemplateId ? 'update the existing' : 'create a new'} template that will be used for employee forms.`}
        />
        <ConfirmationModal
          open={openDeleteDialog !== null}
          onClose={() => setOpenDeleteDialog(null)}
          onConfirm={() => handleDeleteGroup(openDeleteDialog)}
          title="Delete Group"
          message="Are you sure you want to delete this group?"
        />
        <ProgressModal
          open={progressModalOpen}
          message="Saving template... Please wait..."
        />
        <SuccessErrorModal
          open={successErrorModal.open}
          onClose={() =>
            setSuccessErrorModal({ ...successErrorModal, open: false })
          }
          type={successErrorModal.type}
          message={successErrorModal.message}
        />
      </Box>
    </Box>
  );
};

export default EmployeeSettings;