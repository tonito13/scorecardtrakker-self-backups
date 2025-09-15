import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Divider,
  Alert,
  CircularProgress,
} from "@mui/material";
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  PersonAdd as PersonAddIcon,
} from "@mui/icons-material";
import { AxiosInstance } from "../utils/AxiosInstance";

const AssignChildScorecardsDialog = ({ open, onClose, parentScorecard }) => {
  const axios = AxiosInstance();
  const [employees, setEmployees] = useState([]);
  const [template, setTemplate] = useState([]);
  const [templateId, setTemplateId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Child scorecard assignments state
  const [assignments, setAssignments] = useState([
    {
      id: 1,
      assignedEmployeeId: "",
      code: "",
      strategies: parentScorecard?.answers?.Code || "",
      measures: "",
      deadline: "",
      points: "",
      weight: "",
    },
  ]);

  // Fetch template and employees when dialog opens
  useEffect(() => {
    if (open) {
      fetchTemplate();
      fetchEmployees();
      // Reset form when opening
      setAssignments([
        {
          id: 1,
          assignedEmployeeId: "",
          code: "",
          strategies: parentScorecard?.answers?.Code || "",
          measures: "",
          deadline: "",
          points: "",
          weight: "",
        },
      ]);
      setError(null);
      setSuccess(null);
    }
  }, [open, parentScorecard]);

  const fetchTemplate = async () => {
    try {
      const templateRes = await axios.get("/scorecards/getScorecardTemplate.json");
      
      if (templateRes.data.success) {
        const templateData = templateRes.data.structure?.structure || [];
        const templateId = templateRes.data.structure?.template_id;
        
        setTemplate(templateData);
        setTemplateId(templateId);
      } else {
        throw new Error(templateRes.data.message || "Failed to fetch template");
      }
    } catch (error) {
      console.error("Error fetching template:", error);
      setError("Failed to load scorecard template. Please try again.");
    }
  };

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      console.log("🔍 DEBUG: Fetching employees...");
      const response = await axios.get("/employees/getEmployeesData.json");
      console.log("🔍 DEBUG: Employees response:", response.data);
      if (response.data.success) {
        const employeesData = response.data.data.records || response.data.data || [];
        console.log("🔍 DEBUG: Setting employees:", employeesData);
        console.log("🔍 DEBUG: First employee structure:", employeesData[0]);
        console.log("🔍 DEBUG: All employee usernames:", employeesData.map(emp => ({
          id: emp.id,
          employee_unique_id: emp.employee_unique_id,
          username: emp.username,
          usernameType: typeof emp.username,
          allKeys: Object.keys(emp)
        })));
        setEmployees(employeesData);
      } else {
        throw new Error(response.data.message || "Failed to fetch employees");
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
      setError("Failed to load employees. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddAssignment = () => {
    const newId = Math.max(...assignments.map(a => a.id)) + 1;
    setAssignments([
      ...assignments,
      {
        id: newId,
        assignedEmployeeId: "",
        code: "",
        strategies: parentScorecard?.answers?.Code || "",
        measures: "",
        deadline: "",
        points: "",
        weight: "",
      },
    ]);
  };

  const handleRemoveAssignment = (assignmentId) => {
    if (assignments.length > 1) {
      setAssignments(assignments.filter(a => a.id !== assignmentId));
    }
  };

  const handleAssignmentChange = (assignmentId, field, value) => {
    setAssignments(
      assignments.map(assignment =>
        assignment.id === assignmentId
          ? { ...assignment, [field]: value }
          : assignment
      )
    );
  };



  // Build answers structure using actual template field IDs (same as AddScorecard)
  const buildAnswersStructure = (assignment) => {
    console.log("🔍 DEBUG: buildAnswersStructure called", {
      assignment,
      template
    });

    const answers = {};
    
    // Find the field IDs from the template structure
    let codeFieldId = null;
    let strategiesFieldId = null;
    let measuresFieldId = null;
    let deadlineFieldId = null;
    let pointsFieldId = null;
    let weightFieldId = null;
    let groupId = null;
    
    // Extract field IDs from template structure
    template.forEach((group) => {
      console.log("🔍 DEBUG: Processing group", {
        groupId: group.id,
        groupLabel: group.label,
        fields: group.fields
      });

      group.fields.forEach((field) => {
        const fieldLabel = field.customize_field_label || field.label;
        console.log("🔍 DEBUG: Processing field", {
          fieldId: field.id,
          fieldLabel,
          fieldType: field.type
        });

        if (fieldLabel === "Code") {
          codeFieldId = field.id;
          groupId = group.id;
        } else if (fieldLabel === "Strategies/Tactics") {
          strategiesFieldId = field.id;
        } else if (fieldLabel === "Measures") {
          measuresFieldId = field.id;
        } else if (fieldLabel === "Deadline") {
          deadlineFieldId = field.id;
        } else if (fieldLabel === "Points") {
          pointsFieldId = field.id;
        } else if (fieldLabel === "Weight (%)") {
          weightFieldId = field.id;
        }
      });
    });
    
    console.log("🔍 DEBUG: Extracted field IDs", {
      groupId,
      codeFieldId,
      strategiesFieldId,
      measuresFieldId,
      deadlineFieldId,
      pointsFieldId,
      weightFieldId
    });
    
    // Build the answers structure with actual field IDs
    if (groupId) {
      answers[groupId] = {};
      if (codeFieldId) answers[groupId][codeFieldId] = assignment.code;
      if (strategiesFieldId) answers[groupId][strategiesFieldId] = assignment.strategies;
      if (measuresFieldId) answers[groupId][measuresFieldId] = assignment.measures;
      if (deadlineFieldId) answers[groupId][deadlineFieldId] = assignment.deadline;
      if (pointsFieldId) answers[groupId][pointsFieldId] = assignment.points;
      if (weightFieldId) answers[groupId][weightFieldId] = assignment.weight;
    }
    
    console.log("🔍 DEBUG: Built answers structure", {
      answers
    });
    
    return answers;
  };

  const validateAssignments = () => {
    for (const assignment of assignments) {
      if (!assignment.assignedEmployeeId) {
        throw new Error("Please select an employee for all assignments.");
      }
      if (!assignment.code.trim()) {
        throw new Error("Please enter a code for all assignments.");
      }
      if (!assignment.strategies.trim()) {
        throw new Error("Please enter strategies/tactics for all assignments.");
      }
      if (!assignment.measures.trim()) {
        throw new Error("Please enter measures for all assignments.");
      }
      if (!assignment.deadline) {
        throw new Error("Please enter a deadline for all assignments.");
      }
      if (!assignment.points || isNaN(assignment.points)) {
        throw new Error("Please enter valid points for all assignments.");
      }
      if (!assignment.weight || isNaN(assignment.weight)) {
        throw new Error("Please enter valid weight for all assignments.");
      }
    }
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);

      validateAssignments();

      // Prepare child scorecards data using the same structure as regular AddScorecard
      const childScorecards = assignments.map(assignment => {
        // Find the selected employee to get their username
        // Try multiple ways to find the employee since the structure might vary
        let selectedEmployee = employees.find(emp => emp.answer_id === parseInt(assignment.assignedEmployeeId));
        
        // If not found by answer_id, try by employee_unique_id
        if (!selectedEmployee) {
          selectedEmployee = employees.find(emp => emp.employee_unique_id === assignment.assignedEmployeeId);
        }
        
        // If still not found, try by id (fallback)
        if (!selectedEmployee) {
          selectedEmployee = employees.find(emp => emp.id === parseInt(assignment.assignedEmployeeId));
        }
        
        console.log("🔍 DEBUG: Employee lookup for assignment:", {
          assignedEmployeeId: assignment.assignedEmployeeId,
          assignedEmployeeIdType: typeof assignment.assignedEmployeeId,
          selectedEmployee: selectedEmployee,
          selectedEmployeeUsername: selectedEmployee?.username,
          selectedEmployeeUsernameType: typeof selectedEmployee?.username,
          employees: employees.map(emp => ({ 
            id: emp.id, 
            answer_id: emp.answer_id, 
            employee_unique_id: emp.employee_unique_id, 
            username: emp.username, 
            usernameType: typeof emp.username,
            name: `${emp.first_name} ${emp.last_name}` 
          })),
          employeesLength: employees.length,
          firstEmployee: employees[0] ? {
            id: employees[0].id,
            answer_id: employees[0].answer_id,
            employee_unique_id: employees[0].employee_unique_id,
            username: employees[0].username,
            usernameType: typeof employees[0].username,
            allKeys: Object.keys(employees[0])
          } : null
        });
        
        // Build answers structure using actual template field IDs (same as AddScorecard)
        const answers = buildAnswersStructure(assignment);
        
        // Ensure we have the username, not the ID
        const username = selectedEmployee?.username;
        if (!username) {
          console.error("🔍 ERROR: No username found for selected employee:", selectedEmployee);
          throw new Error(`No username found for selected employee: ${assignment.assignedEmployeeId}`);
        }
        
        return {
          assigned_employee_username: username,
          answers: answers,
        };
      });

      console.log("🔍 DEBUG: Creating child scorecards with data:", {
        parent_scorecard_id: parentScorecard.answer_id,
        parentScorecard: parentScorecard,
        child_scorecards: childScorecards,
        template: template,
        templateId: templateId,
        employees: employees.map(emp => ({ id: emp.id, username: emp.username, name: `${emp.first_name} ${emp.last_name}` }))
      });

      const requestPayload = {
        parent_scorecard_id: parentScorecard.answer_id,
        child_scorecards: childScorecards,
      };

      console.log("🔍 DEBUG: Request payload being sent:", JSON.stringify(requestPayload, null, 2));

      const response = await axios.post("/scorecards/createChildScorecards.json", requestPayload);

      if (response.data.success) {
        setSuccess(`Successfully created ${response.data.data.total_created} child scorecard(s)!`);
        setTimeout(() => {
          onClose(true); // Pass true to indicate success
        }, 2000);
      } else {
        throw new Error(response.data.message || "Failed to create child scorecards");
      }
    } catch (error) {
      console.error("Error creating child scorecards:", error);
      setError(error.message || "Failed to create child scorecards. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!submitting) {
      onClose(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          minHeight: "70vh",
        },
      }}
    >
      <DialogTitle sx={{ pb: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <PersonAddIcon color="primary" />
          <Typography variant="h6" fontWeight="bold">
            Assign Child Scorecards
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Create subtasks for: <strong>{parentScorecard?.answers?.Code || "Unknown"}</strong>
        </Typography>
      </DialogTitle>

      <DialogContent sx={{ pt: 2 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {success}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {assignments.map((assignment, index) => (
              <Box
                key={assignment.id}
                sx={{
                  border: "1px solid",
                  borderColor: "grey.300",
                  borderRadius: 2,
                  p: 3,
                  bgcolor: "grey.50",
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                  <Typography variant="h6" fontWeight="bold">
                    Assignment {index + 1}
                  </Typography>
                  {assignments.length > 1 && (
                    <IconButton
                      onClick={() => handleRemoveAssignment(assignment.id)}
                      color="error"
                      size="small"
                    >
                      <DeleteIcon />
                    </IconButton>
                  )}
                </Box>

                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  {/* Employee Selection */}
                  <FormControl fullWidth required>
                    <InputLabel>Select Employee</InputLabel>
                    <Select
                      value={assignment.assignedEmployeeId}
                      onChange={(e) => handleAssignmentChange(assignment.id, "assignedEmployeeId", e.target.value)}
                      label="Select Employee"
                    >
                      {employees.map((employee) => (
                        <MenuItem key={employee.answer_id || employee.employee_unique_id} value={employee.answer_id || employee.employee_unique_id}>
                          {employee.first_name} {employee.last_name} ({employee.job_role?.name || "No Role"})
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  {/* Code */}
                  <TextField
                    fullWidth
                    label="Code"
                    value={assignment.code}
                    onChange={(e) => handleAssignmentChange(assignment.id, "code", e.target.value)}
                    required
                    placeholder="Enter scorecard code"
                  />

                  {/* Strategies/Tactics */}
                  <TextField
                    fullWidth
                    label="Strategies/Tactics"
                    value={assignment.strategies}
                    onChange={(e) => handleAssignmentChange(assignment.id, "strategies", e.target.value)}
                    required
                    multiline
                    rows={2}
                    placeholder="Enter strategies and tactics"
                  />

                  {/* Measures */}
                  <TextField
                    fullWidth
                    label="Measures"
                    value={assignment.measures}
                    onChange={(e) => handleAssignmentChange(assignment.id, "measures", e.target.value)}
                    required
                    multiline
                    rows={4}
                    placeholder="Enter measures and key performance indicators"
                  />

                  {/* Deadline, Points, Weight */}
                  <Box sx={{ display: "flex", gap: 2 }}>
                    <TextField
                      fullWidth
                      label="Deadline"
                      type="date"
                      value={assignment.deadline}
                      onChange={(e) => handleAssignmentChange(assignment.id, "deadline", e.target.value)}
                      required
                      InputLabelProps={{ shrink: true }}
                    />
                    <TextField
                      fullWidth
                      label="Points"
                      type="number"
                      value={assignment.points}
                      onChange={(e) => handleAssignmentChange(assignment.id, "points", e.target.value)}
                      required
                      inputProps={{ min: 0 }}
                    />
                    <TextField
                      fullWidth
                      label="Weight (%)"
                      type="number"
                      value={assignment.weight}
                      onChange={(e) => handleAssignmentChange(assignment.id, "weight", e.target.value)}
                      required
                      inputProps={{ min: 0, max: 100 }}
                    />
                  </Box>
                </Box>
              </Box>
            ))}

            <Button
              startIcon={<AddIcon />}
              onClick={handleAddAssignment}
              variant="outlined"
              sx={{ alignSelf: "flex-start" }}
            >
              Add Another Assignment
            </Button>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 2 }}>
        <Button
          onClick={handleClose}
          disabled={submitting}
          color="inherit"
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={submitting || loading}
          variant="contained"
          startIcon={submitting ? <CircularProgress size={20} /> : <PersonAddIcon />}
        >
          {submitting ? "Creating..." : "Create Child Scorecards"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AssignChildScorecardsDialog;
