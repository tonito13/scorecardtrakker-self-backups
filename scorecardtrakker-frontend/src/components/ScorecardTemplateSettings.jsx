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

// 🚀 Hot Reload Test - This component should automatically refresh when you make changes! ✅ WORKING!
const ScorecardTemplateSettings = () => {
  const axios = AxiosInstance();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [templateName, setTemplateName] = useState("");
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
        label: "Scorecard Information",
        customize_group_label: "Scorecard Information",
        fields: [
          {
            id: Date.now() + 1,
            label: "Code",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Code",
          },
          {
            id: Date.now() + 2,
            label: "Strategies/Tactics",
            type: "text",
            is_required: true,
            options: [],
            customize_field_label: "Strategies/Tactics",
          },
          {
            id: Date.now() + 3,
            label: "Measures",
            type: "textarea",
            is_required: true,
            options: [],
            customize_field_label: "Measures",
          },
          {
            id: Date.now() + 4,
            label: "Deadline",
            type: "date",
            is_required: true,
            options: [],
            customize_field_label: "Deadline",
          },
          {
            id: Date.now() + 5,
            label: "Points",
            type: "number",
            is_required: true,
            options: [],
            customize_field_label: "Points",
          },
          {
            id: Date.now() + 6,
            label: "Weight (%)",
            type: "number",
            is_required: true,
            options: [],
            customize_field_label: "Weight (%)",
          },
        ],
      },
    ];

    // If existing groups are provided, merge them with defaults
    if (existingGroups && existingGroups.length > 0) {
      return existingGroups.map((existingGroup) => {
        // Find matching default group
        const defaultGroup = defaultGroups.find(
          (dg) => dg.label === existingGroup.label
        );

        if (defaultGroup) {
          // Merge existing group with default group
          const mergedGroup = {
            ...existingGroup,
            customize_group_label:
              existingGroup.customize_group_label || existingGroup.label,
            fields: existingGroup.fields.map((existingField) => {
              // Find matching default field
              const defaultField = defaultGroup.fields.find(
                (df) => df.label === existingField.label
              );

              if (defaultField) {
                // Merge existing field with default field
                return {
                  ...existingField,
                  customize_field_label:
                    existingField.customize_field_label || existingField.label,
                  // Preserve default required status for core fields
                  is_required: defaultField.is_required,
                };
              } else {
                // For non-default fields, just ensure proper field labels
                return {
                  ...existingField,
                  customize_field_label:
                    existingField.customize_field_label || existingField.label,
                };
              }
            }),
          };

          // Add any missing default fields
          defaultGroup.fields.forEach((defaultField) => {
            const fieldExists = mergedGroup.fields.some(
              (field) => field.label === defaultField.label
            );
            if (!fieldExists) {
              mergedGroup.fields.push({
                ...defaultField,
                id: Date.now() + Math.random(),
                customize_field_label: defaultField.label,
              });
            }
          });

          return mergedGroup;
        } else {
          // For groups not in default, just ensure proper field labels
          return {
            ...existingGroup,
            customize_group_label:
              existingGroup.customize_group_label || existingGroup.label,
            fields: existingGroup.fields.map((field) => ({
              ...field,
              customize_field_label:
                field.customize_field_label || field.label,
            })),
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
      return group.fields.every(
        (field) => field.id && field.label && field.type
      );
    });
  };

  // Fetch template on component mount
  useEffect(() => {
    fetchTemplate();
  }, []);

  const fetchTemplate = async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        "/scorecard-templates/getScorecardForm.json"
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
        // Set template name for editing
        setTemplateName(existingTemplate.name || 'Scorecard Template');
        setGroups(initializeGroups(existingTemplate.structure)); // Use database groups directly
        setEditTemplateId(existingTemplate.id);
        setHasExistingTemplate(true);
      } else {
        // Set default template name for new templates
        setTemplateName('Scorecard Template');
        setGroups(initializeGroups([])); // Use default groups
        setHasExistingTemplate(false);
        setEditTemplateId(null);
      }
    } catch (err) {
      console.error("Fetch template error:", err);
      // Set default template name on error
      setTemplateName('Scorecard Template');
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

  const handleSaveTemplate = async () => {
    if (!validateForm()) return;
    
    setProgressModalOpen(true);
    try {
      const endpoint = editTemplateId
        ? "/scorecard-templates/updateScorecardForm.json"
        : "/scorecard-templates/addScorecardForm.json";
      
      const data = {
        name: templateName || 'Scorecard Template',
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
          ? "Scorecard template updated successfully!"
          : "Scorecard template saved successfully!",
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

  const validateForm = () => {
    const newErrors = {};
    
    // Validate template name
    if (!templateName?.trim()) {
      newErrors.templateName = "Template name is required";
    }
    
    // Validate groups
    if (!groups || groups.length === 0) {
      newErrors.groups = "At least one group is required";
    }
    
    // Validate each group and its fields
    if (groups && groups.length > 0) {
      groups.forEach((group, groupIndex) => {
        if (!group.customize_group_label?.trim()) {
          newErrors[`group_${groupIndex}`] = "Group title is required";
        }
        
        if (!group.fields || group.fields.length === 0) {
          newErrors[`group_${groupIndex}`] = "Group must have at least one field";
        }
        
        if (group.fields && group.fields.length > 0) {
          group.fields.forEach((field, fieldIndex) => {
            if (!field.customize_field_label?.trim()) {
              newErrors[`field_${groupIndex}_${fieldIndex}`] = "Field label is required";
            }
            
            if (field.type === "select" && (!field.options || field.options.length === 0)) {
              newErrors[`options_${groupIndex}_${fieldIndex}`] = "Options are required for dropdown fields";
            }
            
            // Validate required field types have proper configuration
            if (field.is_required && field.type === "select" && (!field.options || field.options.length === 0)) {
              newErrors[`field_${groupIndex}_${fieldIndex}`] = "Required select fields must have options";
            }
          });
        }
      });
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleGroupLabelChange = (groupIndex, value) => {
    const updatedGroups = [...groups];
    updatedGroups[groupIndex].customize_group_label = value;
    setGroups(updatedGroups);
    // Clear error when user starts typing
    if (errors[`group_${groupIndex}`]) {
      setErrors({ ...errors, [`group_${groupIndex}`]: undefined });
    }
  };

  const handleFieldLabelChange = (groupIndex, fieldIndex, value) => {
    const updatedGroups = [...groups];
    updatedGroups[groupIndex].fields[fieldIndex].customize_field_label = value;
    setGroups(updatedGroups);
    // Clear error when user starts typing
    if (errors[`field_${groupIndex}_${fieldIndex}`]) {
      setErrors({ ...errors, [`field_${groupIndex}_${fieldIndex}`]: undefined });
    }
  };

  const handleFieldTypeChange = (groupIndex, fieldIndex, value) => {
    const updatedGroups = [...groups];
    updatedGroups[groupIndex].fields[fieldIndex].type = value;
    // Clear options if not a select field
    if (value !== "select") {
      updatedGroups[groupIndex].fields[fieldIndex].options = [];
    }
    setGroups(updatedGroups);
  };

  const handleRequiredChange = (groupIndex, fieldIndex, checked) => {
    const updatedGroups = [...groups];
    updatedGroups[groupIndex].fields[fieldIndex].is_required = checked;
    setGroups(updatedGroups);
  };

  const handleAddOption = (groupIndex, fieldIndex) => {
    const updatedGroups = [...groups];
    if (!updatedGroups[groupIndex].fields[fieldIndex].options) {
      updatedGroups[groupIndex].fields[fieldIndex].options = [];
    }
    updatedGroups[groupIndex].fields[fieldIndex].options.push("");
    setGroups(updatedGroups);
  };

  const handleOptionChange = (groupIndex, fieldIndex, optionIndex, value) => {
    const updatedGroups = [...groups];
    updatedGroups[groupIndex].fields[fieldIndex].options[optionIndex] = value;
    setGroups(updatedGroups);
  };

  const handleRemoveOption = (groupIndex, fieldIndex, optionIndex) => {
    const updatedGroups = [...groups];
    updatedGroups[groupIndex].fields[fieldIndex].options.splice(optionIndex, 1);
    setGroups(updatedGroups);
  };

  const handleAddField = (groupIndex) => {
    const updatedGroups = [...groups];
    const newField = {
      id: Date.now() + Math.random(),
      label: `New Field ${updatedGroups[groupIndex].fields.length + 1}`,
      type: "text",
      is_required: false,
      options: [],
      customize_field_label: `New Field ${updatedGroups[groupIndex].fields.length + 1}`,
    };
    updatedGroups[groupIndex].fields.push(newField);
    setGroups(updatedGroups);
  };

  const handleRemoveField = (groupIndex, fieldIndex) => {
    const updatedGroups = [...groups];
    updatedGroups[groupIndex].fields.splice(fieldIndex, 1);
    setGroups(updatedGroups);
  };

  const handleAddGroup = () => {
    const newGroup = {
      id: Date.now() + Math.random(),
      label: `Group ${groups.length + 1}`,
      customize_group_label: `Group ${groups.length + 1}`,
      fields: [],
    };
    setGroups([...groups, newGroup]);
  };

  const handleDeleteGroup = (groupIndex) => {
    // Prevent deletion of the default "Scorecard Information" group
    if (groups[groupIndex].label === "Scorecard Information") {
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: "This scorecard group cannot be deleted.",
      });
      setOpenDeleteDialog(null);
      return;
    }
    const updatedGroups = groups.filter((_, i) => i !== groupIndex);
    setGroups(updatedGroups);
    setOpenDeleteDialog(null);
  };

  const isDefaultField = (fieldLabel) => {
    const defaultFields = [
      "Code",
      "Strategies/Tactics",
      "Measures",
      "Deadline",
      "Points",
      "Weight (%)",
    ];
    return defaultFields.includes(fieldLabel);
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
          Scorecard Template Settings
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
            Scorecard Template Settings
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Customize your scorecard template by organizing fields into groups. Add, edit, or remove fields and groups as needed.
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
                    disabled={group.label === "Scorecard Information"}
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
                            handleFieldLabelChange(groupIndex, fieldIndex, e.target.value)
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
                            handleFieldTypeChange(groupIndex, fieldIndex, e.target.value)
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
                                handleRequiredChange(groupIndex, fieldIndex, e.target.checked)
                              }
                              disabled={isDefaultField(field.label)}
                            />
                          }
                          label="Required"
                        />
                      </Grid>
                      <Grid item xs={1}>
                        <IconButton
                          color="error"
                          onClick={() => handleRemoveField(groupIndex, fieldIndex)}
                          disabled={isDefaultField(field.label)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Grid>
                    </Grid>

                  {field.type === "select" && (
                    <Box sx={{ mt: 1, ml: 1 }}>
                      <Typography variant="subtitle2" color="textSecondary">
                        Options:
                      </Typography>
                      {field.options?.map((option, optionIndex) => (
                        <Box key={optionIndex} sx={{ display: "flex", alignItems: "center", mt: 1 }}>
                        <TextField
                            size="small"
                          value={option}
                            onChange={(e) =>
                              handleOptionChange(groupIndex, fieldIndex, optionIndex, e.target.value)
                            }
                            sx={{ flexGrow: 1, mr: 1 }}
                            placeholder={`Option ${optionIndex + 1}`}
                          error={!!errors[`options_${groupIndex}_${fieldIndex}`]}
                          />
                          <IconButton
                            size="small"
                            onClick={() => handleRemoveOption(groupIndex, fieldIndex, optionIndex)}
                            color="error"
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Box>
                      ))}
                      <Button size="small" onClick={() => handleAddOption(groupIndex, fieldIndex)} color="secondary">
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
              </Paper>
            ))}

            <Paper sx={{ p: 3, borderRadius: 2 }} elevation={3}>
              <Box sx={{ display: "flex", gap: 2 }}>
                <Button
                  variant="outlined"
                  onClick={handleAddGroup}
                  startIcon={<AddCircleIcon />}
                  color="primary"
                >
                  Add Group
                </Button>
                <Button 
                  variant="contained" 
                  onClick={() => setOpenSaveDialog(true)} 
                  color="secondary"
                >
                  {editTemplateId ? "Update Template" : "Save Template"}
                </Button>
              </Box>
            </Paper>
          </>
        )}
      </Box>

      <ConfirmationModal
        open={openSaveDialog}
        onClose={() => setOpenSaveDialog(false)}
        onConfirm={handleSaveTemplate}
        title={editTemplateId ? "Update Scorecard Template" : "Save Scorecard Template"}
        message={`Are you sure you want to ${editTemplateId ? 'update' : 'save'} this scorecard template? 
This action will ${editTemplateId ? 'update the existing' : 'create a new'} template that will be used for scorecard forms.`}
      />
      <ConfirmationModal
        open={openDeleteDialog !== null}
        onClose={() => setOpenDeleteDialog(null)}
        onConfirm={() => handleDeleteGroup(openDeleteDialog)}
        title="Delete Group"
        message="Are you sure you want to delete this group?"
      />

      <ProgressModal open={progressModalOpen} message="Saving scorecard template... Please wait..." />
      <SuccessErrorModal
        open={successErrorModal.open}
        onClose={() => setSuccessErrorModal({ ...successErrorModal, open: false })}
        type={successErrorModal.type}
        message={successErrorModal.message}
      />
    </Box>
  );
};

export default ScorecardTemplateSettings;