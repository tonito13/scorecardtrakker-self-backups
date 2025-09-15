import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Breadcrumbs,
  Link,
  Avatar,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import HomeIcon from '@mui/icons-material/Home';
import GroupIcon from '@mui/icons-material/Group';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { AxiosInstance } from '../utils/AxiosInstance';
import ConfirmationModal from './ConfirmationModal';
import ProgressModal from './ProgressModal';
import SuccessErrorModal from './SuccessErrorModal';

const fieldTypes = [
  { label: 'Short Answer', value: 'text' },
  { label: 'Paragraph', value: 'textarea' },
  { label: 'Dropdown', value: 'select' },
  { label: 'Checkboxes', value: 'checkbox' },
  { label: 'Multiple Choice', value: 'radio' },
  { label: 'Number', value: 'number' }, // Added number field type
];

const rankOrderFieldTypes = [
  { label: 'Short Answer', value: 'text' },
  { label: 'Dropdown', value: 'select' },
  { label: 'Number', value: 'number' }, // Restricted options for Rank/Order
];

const RoleLevelSettings = () => {
  const axios = AxiosInstance();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [errors, setErrors] = useState({});
  const [openDeleteDialog, setOpenDeleteDialog] = useState(null);
  const [openSaveConfirmDialog, setOpenSaveConfirmDialog] = useState(false);
  const [editTemplateId, setEditTemplateId] = useState(null);
  const [hasExistingTemplate, setHasExistingTemplate] = useState(false);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [successErrorModal, setSuccessErrorModal] = useState({
    open: false,
    type: 'success',
    message: '',
  });

  // Initialize groups, ensuring "Level Basic" is always included
  const initializeGroups = (existingGroups) => {
    const now = Date.now();
    
    const defaultGroups = [
      {
        id: now,
        label: 'Level Basic',
        customize_group_label: 'Level Basic',
        fields: [
          {
            id: now + 1,
            label: 'Level',
            type: 'text',
            is_required: true,
            options: [],
            customize_field_label: 'Level',
          },
          {
            id: now + 2,
            label: 'Rank/Order',
            type: 'text', // Default to text, but can be changed to select or number
            is_required: true,
            options: [],
            customize_field_label: 'Rank/Order',
          },
          {
            id: now + 3,
            label: 'Description',
            type: 'textarea',
            is_required: false,
            options: [],
            customize_field_label: 'Description',
          },
        ],
      },
      {
        id: now + 100,
        label: 'Level Requirements',
        customize_group_label: 'Level Requirements',
        fields: [
          { id: now + 101, label: 'Minimum Experience', type: 'text', is_required: false, options: [], customize_field_label: 'Minimum Experience' },
          { id: now + 102, label: 'Required Skills', type: 'textarea', is_required: false, options: [], customize_field_label: 'Required Skills' },
          { id: now + 103, label: 'Education Requirements', type: 'textarea', is_required: false, options: [], customize_field_label: 'Education Requirements' },
        ],
      },
      {
        id: now + 200,
        label: 'Level Benefits',
        customize_group_label: 'Level Benefits',
        fields: [
          { id: now + 201, label: 'Salary Range', type: 'text', is_required: false, options: [], customize_field_label: 'Salary Range' },
          { id: now + 202, label: 'Benefits', type: 'textarea', is_required: false, options: [], customize_field_label: 'Benefits' },
          { id: now + 203, label: 'Career Path', type: 'textarea', is_required: false, options: [], customize_field_label: 'Career Path' },
        ],
      }
    ];

    // If there are existing groups, merge them with defaults
    if (existingGroups && existingGroups.length > 0) {
      const mergedGroups = defaultGroups.map((defaultGroup) => {
        const existingGroup = existingGroups.find((eg) => eg.label === defaultGroup.label);
        if (!existingGroup) return defaultGroup;

        const mergedGroup = {
          ...defaultGroup,
          id: existingGroup.id || defaultGroup.id,
          customize_group_label: existingGroup.customize_group_label || existingGroup.label,
        };

        const mergedFields = defaultGroup.fields.map((defaultField) => {
          const existingField = existingGroup.fields.find((ef) => ef.label === defaultField.label);
          if (existingField) {
            return {
              ...defaultField,
              id: existingField.id || defaultField.id,
              type: existingField.type || defaultField.type,
              is_required: existingField.is_required ?? defaultField.is_required,
              options: existingField.options || defaultField.options,
              customize_field_label: existingField.customize_field_label || existingField.label,
            };
          }
          return defaultField;
        });

        const additionalFields = existingGroup.fields
          .filter((ef) => !defaultGroup.fields.some((df) => df.label === ef.label))
          .map((field) => ({
            ...field,
            customize_field_label: field.customize_field_label || field.label,
          }));

        mergedGroup.fields = [...mergedFields, ...additionalFields];
        return mergedGroup;
      });

      const additionalGroups = existingGroups
        .filter((eg) => !defaultGroups.some((dg) => dg.label === eg.label))
        .map((group) => ({
          ...group,
          customize_group_label: group.customize_group_label || group.label,
          fields: group.fields.map((field) => ({
            ...field,
            customize_field_label: field.customize_field_label || field.label,
          })),
        }));

      return [...mergedGroups, ...additionalGroups];
    }

    return defaultGroups;
  };

  // Fetch template on component mount
  useEffect(() => {
    fetchTemplate();
  }, []);

  const fetchTemplate = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/templates-settings/getRoleLevelForm.json');
      const fetchedTemplates = res.data?.data;
      if (fetchedTemplates && fetchedTemplates.length > 0) {
        const existingTemplate = fetchedTemplates[0];
        const updatedGroups = initializeGroups(existingTemplate.structure || []);
        setGroups(updatedGroups);
        setEditTemplateId(existingTemplate.id);
        setHasExistingTemplate(true);
      } else {
        setGroups(initializeGroups([]));
      }
    } catch (err) {
      console.error('Fetch template error:', err);
      setGroups(initializeGroups([]));
    } finally {
      setLoading(false);
    }
  };

  const handleAddGroup = () => {
    const newGroup = {
      id: Date.now(),
      label: 'New Group', // Set a default label that won't be changed
      customize_group_label: '', // This will be what the user customizes
      fields: [],
    };
    setGroups([...groups, newGroup]);
  };

  const handleDeleteGroup = (groupIndex) => {
    const group = groups[groupIndex];
    const protectedGroups = ['Level Basic'];
    
    if (protectedGroups.includes(group.label)) {
      setSuccessErrorModal({
        open: true,
        type: 'error',
        message: `The ${group.label} group cannot be deleted.`,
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
    const group = updated[groupIndex];
    
    // Always update only the customize_group_label, never the original label
    group.customize_group_label = value;

    setGroups(updated);
    validateField(groupIndex);
  };

  const handleAddField = (groupIndex) => {
    const updated = [...groups];
    updated[groupIndex].fields.push({
      id: Date.now(),
      label: 'New Field', // Set a default label that won't be changed
      type: 'text',
      is_required: false,
      options: [],
      customize_field_label: '', // This will be what the user customizes
    });
    setGroups(updated);
  };

  const handleFieldChange = (groupIndex, fieldIndex, key, value) => {
    const updated = [...groups];
    const field = updated[groupIndex].fields[fieldIndex];

    if (key === 'label') {
      // Always update only the customize_field_label, never the original label
      updated[groupIndex].fields[fieldIndex].customize_field_label = value;
    } else {
      updated[groupIndex].fields[fieldIndex][key] = value;
    }

    if (key === 'type' && ['select', 'checkbox', 'radio'].includes(value)) {
      if (!updated[groupIndex].fields[fieldIndex].options.length) {
        updated[groupIndex].fields[fieldIndex].options = [''];
      }
    } else if (key === 'type') {
      updated[groupIndex].fields[fieldIndex].options = [];
    }

    setGroups(updated);
    validateField(groupIndex, fieldIndex);
  };

  const handleOptionChange = (groupIndex, fieldIndex, optionIndex, value) => {
    const updated = [...groups];
    updated[groupIndex].fields[fieldIndex].options[optionIndex] = value;
    setGroups(updated);
    validateField(groupIndex, fieldIndex);
  };

  const handleAddOption = (groupIndex, fieldIndex) => {
    const updated = [...groups];
    updated[groupIndex].fields[fieldIndex].options.push('');
    setGroups(updated);
  };

  const handleRemoveField = (groupIndex, fieldIndex) => {
    const field = groups[groupIndex].fields[fieldIndex];
    if (['Level', 'Rank/Order', 'Description'].includes(field.label)) {
      setSuccessErrorModal({
        open: true,
        type: 'error',
        message: `The ${field.label} field cannot be deleted.`,
      });
      return;
    }
    const updated = [...groups];
    updated[groupIndex].fields = updated[groupIndex].fields.filter((_, i) => i !== fieldIndex);
    setGroups(updated);
  };

  const validateForm = () => {
    const newErrors = {};
    groups.forEach((group, groupIndex) => {
      if (!group.customize_group_label) {
        newErrors[`group_${groupIndex}`] = 'Group label is required.';
      }
      group.fields.forEach((field, fieldIndex) => {
        if (!field.customize_field_label) {
          newErrors[`field_${groupIndex}_${fieldIndex}`] = 'Field label is required.';
        }
        if (['select', 'checkbox', 'radio'].includes(field.type)) {
          if (!field.options || field.options.some((opt) => !opt)) {
            newErrors[`options_${groupIndex}_${fieldIndex}`] = 'All options must be filled.';
          }
        }
      });
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateField = (groupIndex, fieldIndex = null) => {
    const newErrors = { ...errors };
    if (!groups[groupIndex].customize_group_label) {
      newErrors[`group_${groupIndex}`] = 'Group label is required.';
    } else {
      delete newErrors[`group_${groupIndex}`];
    }
    if (fieldIndex !== null) {
      const field = groups[groupIndex].fields[fieldIndex];
      if (!field.customize_field_label) {
        newErrors[`field_${groupIndex}_${fieldIndex}`] = 'Field label is required.';
      } else {
        delete newErrors[`field_${groupIndex}_${fieldIndex}`];
      }
      if (['select', 'checkbox', 'radio'].includes(field.type) &&
          (!field.options || field.options.some((opt) => !opt))) {
        newErrors[`options_${groupIndex}_${fieldIndex}`] = 'All options must be filled.';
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
        ? '/templates-settings/updateLevelTemplate.json'
        : '/templates-settings/addLevelTemplate.json';
      const data = {
        name: 'role_level',
        structure: groups,
      };
      if (editTemplateId) {
        data.id = editTemplateId;
      }

      const res = await axios.post(endpoint, data);

      setProgressModalOpen(false);
      setSuccessErrorModal({
        open: true,
        type: 'success',
        message: editTemplateId ? 'Template updated successfully!' : 'Template saved successfully!',
      });
      setEditTemplateId(null);
      fetchTemplate();
    } catch (err) {
      console.error('Save error:', err);
      const errorMessage = err.response?.data?.message || 'Failed to save template.';
      setProgressModalOpen(false);
      setSuccessErrorModal({
        open: true,
        type: 'error',
        message: errorMessage,
      });
    }
  };

  const handleSaveConfirm = () => {
    setOpenSaveConfirmDialog(false);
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
          Role Level Settings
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
            Role Level Settings
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Customize your role level template by organizing fields into groups. Add, edit, or remove fields and groups as needed.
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
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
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
                  disabled={['Level Basic'].includes(group.label)}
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
                          handleFieldChange(groupIndex, fieldIndex, 'label', e.target.value)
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
                          handleFieldChange(groupIndex, fieldIndex, 'type', e.target.value)
                        }
                        disabled={field.label === 'Level'} // Disable for Name field
                      >
                        {(field.label === 'Rank/Order' ? rankOrderFieldTypes : fieldTypes).map((type) => (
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
                              handleFieldChange(groupIndex, fieldIndex, 'is_required', e.target.checked)
                            }
                            disabled={['Level', 'Rank/Order'].includes(field.label)}
                          />
                        }
                        label="Required"
                      />
                    </Grid>
                    <Grid item xs={1}>
                      <IconButton
                        color="error"
                        onClick={() => handleRemoveField(groupIndex, fieldIndex)}
                        disabled={['Level', 'Rank/Order', 'Description'].includes(field.label)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Grid>
                  </Grid>

                  {['select', 'checkbox', 'radio'].includes(field.type) && (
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
                            handleOptionChange(groupIndex, fieldIndex, optIndex, e.target.value)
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

              {/* Add Field button moved to bottom of group */}
              <Box sx={{ display: 'flex', justifyContent: 'flex-start', mt: 2 }}>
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
            <Box sx={{ display: 'flex', gap: 2 }}>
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
                onClick={() => setOpenSaveConfirmDialog(true)}
                color="secondary"
                disabled={hasExistingTemplate && !editTemplateId}
              >
                {editTemplateId ? 'Update Template' : 'Save Template'}
              </Button>
            </Box>
          </Paper>
          </>
        )}
      </Box>

      {/* Delete Group Confirmation Modal */}
      <ConfirmationModal
        open={openDeleteDialog !== null}
        onClose={() => setOpenDeleteDialog(null)}
        onConfirm={() => handleDeleteGroup(openDeleteDialog)}
        title="Delete Group"
        message="Are you sure you want to delete this group?"
      />

      {/* Save Template Confirmation Modal */}
      <ConfirmationModal
        open={openSaveConfirmDialog}
        onClose={() => setOpenSaveConfirmDialog(false)}
        onConfirm={handleSaveConfirm}
        title={editTemplateId ? "Update Role Level Template" : "Save Role Level Template"}
        message={`Are you sure you want to ${editTemplateId ? 'update' : 'save'} this role level template? 
This action will ${editTemplateId ? 'update the existing' : 'create a new'} template that will be used for role level forms.`}
      />

      {/* Progress Modal */}
      <ProgressModal
        open={progressModalOpen}
        message="Saving template... Please wait..."
      />

      {/* Success/Error Modal */}
      <SuccessErrorModal
        open={successErrorModal.open}
        onClose={() => setSuccessErrorModal({ ...successErrorModal, open: false })}
        type={successErrorModal.type}
        message={successErrorModal.message}
      />
    </Box>
  );
};

export default RoleLevelSettings;