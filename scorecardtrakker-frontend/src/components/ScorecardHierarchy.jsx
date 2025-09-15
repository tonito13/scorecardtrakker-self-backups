import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Box,
  Typography,
  Button,
  LinearProgress,
  Breadcrumbs,
  Link,
  Card,
  CardContent,
  TextField,
  InputAdornment,
  IconButton,
  Collapse,
  Chip,
  Avatar,
  Tooltip,
} from "@mui/material";
import {
  ArrowBack,
  Search as SearchIcon,
  Add as AddIcon,
  Remove as RemoveIcon,
  Assessment as AssessmentIcon,
  Person as PersonIcon,
  Info as InfoIcon,
  Visibility as VisibilityIcon,
  Edit as EditIcon,
  Home as HomeIcon,
  NavigateNext as NavigateNextIcon,
  Clear as ClearIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { AxiosInstance } from "../utils/AxiosInstance";
import useAuth from "../hooks/UseAuth";
import debounce from "lodash/debounce";

const ScorecardHierarchy = () => {
  const navigate = useNavigate();
  const axios = AxiosInstance();
  const { auth } = useAuth();
  const [scorecards, setScorecards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedItems, setExpandedItems] = useState(new Set());
  const [employees, setEmployees] = useState([]);
  const [evaluations, setEvaluations] = useState(new Map()); // Map of scorecard_unique_id to evaluations

  // Get current user
  const currentUser = auth?.user;
  const currentUsername = currentUser?.username;

  // Safe request wrapper for consistent error handling
  const safeRequest = async (fn) => {
    try {
      return await fn();
    } catch (err) {
      // 401 errors are now handled centrally in AxiosInstance
      throw err;
    }
  };

  // Fetch employees exactly like ViewScorecard
  const fetchEmployees = async () => {
    try {
      const response = await axios.get("/employees/getEmployees.json");
      if (response.data.success) {
        const employeeData = response.data.data || [];
        setEmployees(employeeData);
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  // Fetch evaluations for all scorecards
  const fetchEvaluations = async (scorecardIds) => {
    if (!scorecardIds || scorecardIds.length === 0) return;

    try {
      const evaluationPromises = scorecardIds.map(async (scorecardId) => {
        try {
          const response = await axios.get("/scorecard-evaluations/getScorecardEvaluations.json", {
            params: { scorecard_unique_id: scorecardId }
          });
          return { scorecardId, evaluations: response.data.success ? response.data.data || [] : [] };
        } catch (error) {
          console.error(`Error fetching evaluations for ${scorecardId}:`, error);
          return { scorecardId, evaluations: [] };
        }
      });

      const results = await Promise.all(evaluationPromises);
      const evaluationsMap = new Map();
      
      results.forEach(({ scorecardId, evaluations }) => {
        evaluationsMap.set(scorecardId, evaluations);
      });

      setEvaluations(evaluationsMap);
    } catch (error) {
      console.error("Error fetching evaluations:", error);
    }
  };

  // Get employee name exactly like ViewScorecard
  const getEmployeeName = (username) => {
    if (!username) {
      return "N/A";
    }
    
    if (!employees.length) {
      return "Loading..."; // Show loading state instead of username
    }
    
    // Look up by username
    const employee = employees.find(emp => emp.username === username);
    
    return employee ? `${employee.first_name} ${employee.last_name}` : "Unknown Employee";
  };

  // Get the most recent evaluation for a scorecard
  const getMostRecentEvaluation = (scorecardId) => {
    const scorecardEvaluations = evaluations.get(scorecardId) || [];
    if (scorecardEvaluations.length === 0) return null;
    
    // Sort by evaluation_date descending and return the first (most recent)
    return scorecardEvaluations
      .filter(evaluation => evaluation.grade !== null && evaluation.grade !== undefined)
      .sort((a, b) => new Date(b.evaluation_date) - new Date(a.evaluation_date))[0] || null;
  };

  // Get score display and color information
  const getScoreDisplay = (scorecardId, maxPoints) => {
    const evaluation = getMostRecentEvaluation(scorecardId);
    if (!evaluation || evaluation.grade === null || evaluation.grade === undefined) {
      return { display: "No evaluation", percentage: 0, hasEvaluation: false };
    }

    const score = evaluation.grade;
    const percentage = maxPoints > 0 ? (score / maxPoints) * 100 : 0;
    
    return {
      display: `${score}/${maxPoints}`,
      percentage: Math.min(Math.max(percentage, 0), 100), // Clamp between 0 and 100
      hasEvaluation: true
    };
  };

  // Get color based on percentage (red 0% to green 100%)
  const getScoreColor = (percentage) => {
    // Clamp percentage between 0 and 100
    const clampedPercentage = Math.min(Math.max(percentage, 0), 100);
    
    // Use predefined colors for better visibility
    if (clampedPercentage >= 90) return '#4caf50'; // Green - Excellent
    if (clampedPercentage >= 80) return '#8bc34a'; // Light Green - Very Good
    if (clampedPercentage >= 70) return '#cddc39'; // Lime - Good
    if (clampedPercentage >= 60) return '#ffeb3b'; // Yellow - Fair
    if (clampedPercentage >= 50) return '#ffc107'; // Amber - Below Average
    if (clampedPercentage >= 40) return '#ff9800'; // Orange - Poor
    if (clampedPercentage >= 30) return '#ff5722'; // Deep Orange - Very Poor
    if (clampedPercentage >= 20) return '#f44336'; // Red - Bad
    if (clampedPercentage >= 10) return '#d32f2f'; // Dark Red - Very Bad
    return '#b71c1c'; // Darkest Red - Worst
  };

  // Get color with opacity for background
  const getScoreColorWithOpacity = (percentage, opacity = 0.15) => {
    const baseColor = getScoreColor(percentage);
    if (baseColor.startsWith('#')) {
      // Convert hex to rgba
      const hex = baseColor.replace('#', '');
      const r = parseInt(hex.substr(0, 2), 16);
      const g = parseInt(hex.substr(2, 2), 16);
      const b = parseInt(hex.substr(4, 2), 16);
      return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }
    return baseColor;
  };

  // Fetch scorecards data using the same pattern as Scorecards.jsx
  const fetchScorecards = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch employees first to ensure proper name display
      await fetchEmployees();

      const params = {
        page: 1, // Backend expects 1-based pagination
        limit: 1000, // Get all scorecards for hierarchy view
        search: "",
        sortField: "",
        sortOrder: "asc",
      };

      const scorecardsResponse = await safeRequest(() =>
        axios.get("/scorecards/getScorecardsData.json", { params })
      );
      
      if (!scorecardsResponse.data.success) {
        throw new Error(
          scorecardsResponse.data.message || "Failed to fetch scorecards"
        );
      }
      
      const records = scorecardsResponse.data.data.records || scorecardsResponse.data.data;
      setScorecards(records);
      setError(null);
      
      // Fetch evaluations for all scorecards
      const scorecardIds = records.map(record => record.scorecard_unique_id).filter(Boolean);
      if (scorecardIds.length > 0) {
        await fetchEvaluations(scorecardIds);
      }
    } catch (error) {
      console.error("Error fetching scorecards:", error);
      setError(
        error.message || "Failed to load scorecards. Please try again."
      );
      setScorecards([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Build hierarchy structure with memoization
  const buildHierarchy = useCallback(() => {
    // Early return if no scorecards
    if (!scorecards || scorecards.length === 0) {
      return { hierarchy: [], childrenMap: new Map() };
    }
    
    
    const hierarchy = [];
    const childrenMap = new Map();
    const scorecardMap = new Map();
    
    // First pass: create a map of all scorecards by their unique ID
    scorecards.forEach(scorecard => {
      if (scorecard.scorecard_unique_id) {
        scorecardMap.set(scorecard.scorecard_unique_id, scorecard);
      }
    });
    
    
    // Second pass: organize into hierarchy
    scorecards.forEach(scorecard => {
      
      if (scorecard.parent_scorecard_id) {
        // This is a child scorecard - find the parent by scorecard_unique_id
        const parentScorecard = scorecards.find(parent => 
          parent.answer_id == scorecard.parent_scorecard_id
        );
        
        if (parentScorecard) {
          const parentUniqueId = parentScorecard.scorecard_unique_id;
          if (!childrenMap.has(parentUniqueId)) {
            childrenMap.set(parentUniqueId, []);
          }
          childrenMap.get(parentUniqueId).push(scorecard);
        } else {
          // Parent not found, treat as top-level
          hierarchy.push(scorecard);
        }
      } else {
        // Top-level scorecard
        hierarchy.push(scorecard);
      }
    });

    return { hierarchy, childrenMap };
  }, [scorecards]);

  // Get hierarchy and children map using memoization
  const { hierarchy, childrenMap } = useMemo(() => buildHierarchy(), [buildHierarchy]);

  // Filter hierarchy based on search term using comprehensive search
  const filteredHierarchy = useMemo(() => {
    if (!searchTerm) return hierarchy;
    
    const getDataForHeader = (headerId, scorecard) => {
      const answers = scorecard.answers || {};
      const answerKeys = Object.keys(answers);
      let value = "N/A";
      
      const fieldOrder = {
        scorecardCode: 0,    // Code
        strategies: 1,       // Strategies/Tactics
        measures: 2,         // Measures
        deadline: 3,         // Deadline
        points: 4,           // Points
        weight: 5,           // Weight (%)
      };
      
      const fieldIndex = fieldOrder[headerId];
      
      if (fieldIndex !== undefined && answerKeys[fieldIndex]) {
        const fieldKey = answerKeys[fieldIndex];
        value = answers[fieldKey];
      }
      
      return value;
    };
    
    // Comprehensive search function that checks all fields
    const scorecardMatchesSearch = (scorecard) => {
      const searchLower = searchTerm.toLowerCase();
      
      // Get all scorecard data
      const scorecardCode = getDataForHeader("scorecardCode", scorecard);
      const strategies = getDataForHeader("strategies", scorecard);
      const measures = getDataForHeader("measures", scorecard);
      const deadline = getDataForHeader("deadline", scorecard);
      const points = getDataForHeader("points", scorecard);
      const weight = getDataForHeader("weight", scorecard);
      const assignedEmployeeName = getEmployeeName(scorecard.assigned_employee_username);
      
      // Additional searchable fields
      const uniqueId = scorecard.scorecard_unique_id || "";
      const createdBy = scorecard.created_by || "";
      const parentId = scorecard.parent_scorecard_id || "";
      
      // Search through all fields including metadata
      const matchesSearch = 
        (scorecardCode && scorecardCode.toLowerCase().includes(searchLower)) ||
        (strategies && strategies.toLowerCase().includes(searchLower)) ||
        (measures && measures.toLowerCase().includes(searchLower)) ||
        (deadline && deadline.toLowerCase().includes(searchLower)) ||
        (points && points.toString().toLowerCase().includes(searchLower)) ||
        (weight && weight.toString().toLowerCase().includes(searchLower)) ||
        (assignedEmployeeName && assignedEmployeeName.toLowerCase().includes(searchLower)) ||
        (uniqueId && uniqueId.toLowerCase().includes(searchLower)) ||
        (createdBy && createdBy.toLowerCase().includes(searchLower)) ||
        (parentId && parentId.toString().toLowerCase().includes(searchLower));
      
      return matchesSearch;
    };
    
    // Recursive function to filter hierarchy including children
    const filterHierarchyWithChildren = (scorecards) => {
      return scorecards.map(scorecard => {
        const children = childrenMap.get(scorecard.scorecard_unique_id) || [];
        const filteredChildren = filterHierarchyWithChildren(children);
        
        // Check if this scorecard matches or has matching children
        const scorecardMatches = scorecardMatchesSearch(scorecard);
        const hasMatchingChildren = filteredChildren.length > 0;
        
        // If this scorecard matches or has matching children, include it
        if (scorecardMatches || hasMatchingChildren) {
          return {
            ...scorecard,
            // Include filtered children if any exist
            ...(hasMatchingChildren && { _filteredChildren: filteredChildren })
          };
        }
        
        return null;
      }).filter(Boolean);
    };
    
    // Filter the main hierarchy
    const filtered = filterHierarchyWithChildren(hierarchy);
    
    // Return the filtered hierarchy maintaining parent-child relationships
    return filtered;
  }, [hierarchy, searchTerm, employees, childrenMap, evaluations]);

  // Render individual scorecard item with proper hierarchy
  const renderScorecardItem = useCallback((scorecard, level = 0) => {
    if (!scorecard || !scorecard.scorecard_unique_id) {
      return null;
    }

    // Use filtered children if they exist (from search), otherwise use all children
    const children = scorecard._filteredChildren || childrenMap.get(scorecard.scorecard_unique_id) || [];
    const hasChildren = children.length > 0;
    const isExpanded = expandedItems.has(scorecard.scorecard_unique_id);

    const toggleExpanded = () => {
      const newExpanded = new Set(expandedItems);
      if (isExpanded) {
        newExpanded.delete(scorecard.scorecard_unique_id);
      } else {
        newExpanded.add(scorecard.scorecard_unique_id);
      }
      setExpandedItems(newExpanded);
    };

    // Extract scorecard data for display using the same pattern as Scorecards.jsx
    const getDataForHeader = (headerId, scorecard) => {
      // Extract data from the JSON answers field - handle both string and object formats
      let answers = scorecard.answers || {};
      
      // Parse JSON string if needed
      if (typeof answers === 'string') {
        try {
          answers = JSON.parse(answers);
        } catch (e) {
          console.error('Failed to parse answers JSON:', e);
          return "N/A";
        }
      }
      
      // Handle nested structure (group ID -> field ID -> value)
      let flatAnswers = {};
      if (typeof answers === 'object' && answers !== null) {
        const answerKeys = Object.keys(answers);
        if (answerKeys.length > 0) {
          // Check if the first key looks like a group ID (long number) or if it's already flat
          const firstKey = answerKeys[0];
          if (typeof answers[firstKey] === 'object' && answers[firstKey] !== null) {
            // It's nested, flatten it
            answerKeys.forEach(groupId => {
              if (typeof answers[groupId] === 'object' && answers[groupId] !== null) {
                Object.assign(flatAnswers, answers[groupId]);
              }
            });
          } else {
            // It's already flat
            flatAnswers = answers;
          }
        }
      }
      
      // Get values from flattened answers using the same index-based approach as ViewScorecard
      const flatAnswerKeys = Object.keys(flatAnswers);
      let value = "N/A";
      
      // Map header IDs to the order of fields in the template
      const fieldOrder = {
        scorecardCode: 0,    // Code
        strategies: 1,       // Strategies/Tactics
        measures: 2,         // Measures
        deadline: 3,         // Deadline
        points: 4,           // Points
        weight: 5,           // Weight (%)
      };
      
      const fieldIndex = fieldOrder[headerId];
      
      if (fieldIndex !== undefined && flatAnswerKeys[fieldIndex]) {
        const fieldKey = flatAnswerKeys[fieldIndex];
        value = flatAnswers[fieldKey] || "N/A";
      }
      
      return value;
    };

    const scorecardCode = getDataForHeader("scorecardCode", scorecard);
    const description = getDataForHeader("strategies", scorecard);
    const assignedEmployeeName = getEmployeeName(scorecard.assigned_employee_username);
    const deadline = getDataForHeader("deadline", scorecard);
    const maxPoints = getDataForHeader("points", scorecard);
    
    // Get score display and color
    const scoreData = getScoreDisplay(scorecard.scorecard_unique_id, maxPoints);
    const scoreColor = getScoreColor(scoreData.percentage);
    
    // Debug logging for color calculation
    if (scoreData.hasEvaluation) {
      console.log(`Scorecard ${scorecardCode}: ${scoreData.display}, Percentage: ${scoreData.percentage}%, Color: ${scoreColor}`);
    }

    return (
      <Box key={scorecard.scorecard_unique_id} sx={{ mb: 1 }}>
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'flex-start',
          position: 'relative'
        }}>
          {/* Hierarchy lines and indentation */}
          {level > 0 && (
            <Box sx={{ 
              width: 50, 
              height: '100%',
              position: 'relative',
              flexShrink: 0,
              backgroundColor: 'rgba(156, 39, 176, 0.05)', // Light purple background
              border: '1px solid rgba(156, 39, 176, 0.1)',
              borderRadius: '4px 0 0 4px'
            }}>
              {/* Vertical line */}
              <Box sx={{
                position: 'absolute',
                left: 25,
                top: 0,
                bottom: 0,
                width: 4,
                backgroundColor: 'primary.main',
                zIndex: 2,
                borderRadius: '2px'
              }} />
              {/* Horizontal line */}
              <Box sx={{
                position: 'absolute',
                left: 25,
                top: 30,
                width: 25,
                height: 4,
                backgroundColor: 'primary.main',
                zIndex: 2,
                borderRadius: '2px'
              }} />
              {/* Connection dot */}
              <Box sx={{
                position: 'absolute',
                left: 22,
                top: 28,
                width: 10,
                height: 10,
                backgroundColor: 'primary.main',
                borderRadius: '50%',
                zIndex: 3,
                border: '2px solid white'
              }} />
            </Box>
          )}

          {/* Main content */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Card
              sx={{
                borderLeft: hasChildren ? "4px solid" : "4px solid transparent",
                borderLeftColor: hasChildren ? "primary.main" : "transparent",
                boxShadow: 2,
                "&:hover": {
                  boxShadow: 4,
                  transform: "translateY(-2px)",
                  transition: "all 0.3s ease-in-out",
                },
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  {/* Expand/Collapse button - only show if has children */}
                  {hasChildren && (
                    <Box sx={{ 
                      width: 40, 
                      height: 40, 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <Button
                        onClick={toggleExpanded}
                        variant="contained"
                        color="primary"
                        sx={{
                          minWidth: 36,
                          width: 36,
                          height: 36,
                          borderRadius: "50%",
                          p: 0,
                          backgroundColor: "#9c27b0",
                          "&:hover": {
                            backgroundColor: "#9c27b0",
                          },
                          "&:active": {
                            backgroundColor: "#9c27b0",
                          },
                        }}
                      >
                        {isExpanded ? (
                          <RemoveIcon sx={{ fontSize: 20 }} />
                        ) : (
                          <AddIcon sx={{ fontSize: 20 }} />
                        )}
                      </Button>
                    </Box>
                  )}

                  {/* Scorecard details */}
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 600,
                          color: 'primary.main',
                          cursor: 'pointer',
                          '&:hover': {
                            textDecoration: 'underline'
                          }
                        }}
                        onClick={() => navigate(`/scorecards/view/${scorecard.scorecard_unique_id}`, {
                          state: { from: 'hierarchy' }
                        })}
                      >
                        {scorecardCode}
                      </Typography>
                      <Chip 
                        label={scoreData.display}
                        size="small"
                        sx={{ 
                          fontSize: '0.75rem',
                          backgroundColor: scoreData.hasEvaluation ? scoreColor : '#9e9e9e',
                          color: 'white',
                          fontWeight: 600
                        }}
                      />
                    </Box>
                    <Typography
                      variant="body1"
                      sx={{
                        mb: 1,
                        color: 'text.primary',
                        fontWeight: 500
                      }}
                    >
                      {description}
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
                      <Chip
                        icon={<PersonIcon />}
                        label={assignedEmployeeName}
                        size="small"
                        variant="outlined"
                        sx={{ fontSize: '0.75rem' }}
                      />
                      <Typography variant="caption" color="text.secondary">
                        Deadline: {deadline}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Action buttons */}
                  <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
                    <Tooltip title="View Details">
                      <IconButton
                        size="small"
                        onClick={() => navigate(`/scorecards/view/${scorecard.scorecard_unique_id}`, {
                          state: { from: 'hierarchy' }
                        })}
                        sx={{
                          color: 'primary.main',
                          '&:hover': {
                            backgroundColor: 'primary.50'
                          }
                        }}
                      >
                        <VisibilityIcon />
                      </IconButton>
                    </Tooltip>
                    {/* Only show edit button if current user is the creator */}
                    {currentUsername && scorecard.created_by === currentUsername && (
                      <Tooltip title="Edit Scorecard">
                        <IconButton
                          size="small"
                          color="secondary"
                          onClick={() => navigate(`/scorecards/edit/${scorecard.scorecard_unique_id}`, {
                            state: { from: 'hierarchy' }
                          })}
                          sx={{
                            '&:hover': {
                              backgroundColor: 'secondary.light',
                              color: 'white'
                            }
                          }}
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </Box>
              </CardContent>
            </Card>

            {/* Render children if expanded */}
            {hasChildren && (
              <Collapse in={isExpanded}>
                <Box sx={{ mt: 1 }}>
                  {children.map((child) => renderScorecardItem(child, level + 1))}
                </Box>
              </Collapse>
            )}
          </Box>
        </Box>
      </Box>
    );
  }, [childrenMap, expandedItems, navigate, searchTerm]);

  // Handle back navigation
  const handleBack = () => {
    navigate('/scorecards');
  };

  // Debounced search handler
  const debouncedSearch = useMemo(
    () => debounce((term) => {
      setSearchTerm(term);
    }, 300),
    []
  );

  const handleSearchChange = (event) => {
    debouncedSearch(event.target.value);
  };

  const handleClearSearch = () => {
    setSearchTerm("");
  };

  useEffect(() => {
    fetchScorecards();
  }, [fetchScorecards]);

  if (loading) {
    return (
      <Box sx={{ width: "100%", py: 4, px: 3 }}>
        <Box sx={{ mb: 4, display: "flex", alignItems: "center", gap: 2 }}>
          <LinearProgress sx={{ flex: 1 }} />
          <Typography variant="body2" color="text.secondary">
            Loading hierarchy...
          </Typography>
        </Box>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ width: "100%", py: 4, px: 3 }}>
        <Typography variant="h6" color="error" sx={{ mb: 2 }}>
          Error Loading Hierarchy
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {error}
        </Typography>
        <Button
          variant="contained"
          onClick={fetchScorecards}
          sx={{ mr: 2 }}
        >
          Retry
        </Button>
        <Button
          variant="outlined"
          onClick={handleBack}
        >
          Back to Scorecards
        </Button>
      </Box>
    );
  }

  // Handle case where no scorecards are available
  if (!scorecards || scorecards.length === 0) {
    return (
      <Box sx={{ width: "100%", py: 4, px: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          No Scorecards Available
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          There are no scorecards to display in the hierarchy view.
        </Typography>
        <Button
          variant="contained"
          onClick={() => navigate('/scorecards/add')}
          sx={{ mr: 2 }}
        >
          Create First Scorecard
        </Button>
        <Button
          variant="outlined"
          onClick={handleBack}
        >
          Back to Scorecards
        </Button>
      </Box>
    );
  }


  return (
    <Box sx={{ 
      minHeight: '100vh', 
      bgcolor: 'grey.50',
      py: 3
    }}>
      {/* Header Section */}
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
            <InfoIcon sx={{ mr: 0.5 }} fontSize="small" />
            Scorecard Hierarchy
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
            <InfoIcon fontSize="large" />
          </Avatar>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h4" fontWeight="bold" color="primary.main">
              Scorecard Hierarchy
            </Typography>
            <Typography variant="body1" color="text.secondary">
              View the complete organizational hierarchy of scorecards
            </Typography>
          </Box>
          <IconButton
            onClick={handleBack}
            aria-label="Go back"
          >
            <ArrowBack />
          </IconButton>
        </Box>
      </Box>

      <Box sx={{ px: 3 }}>
        {/* Content Card */}
        <Box sx={{ 
          boxShadow: 3,
          borderRadius: 3,
          width: '100%',
          bgcolor: 'white'
        }}>
          <Box sx={{ p: 3 }}>
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 1, 
              mb: 3,
              pb: 2,
              borderBottom: '2px solid',
              borderColor: 'primary.main'
            }}>
              <AssessmentIcon color="primary" />
              <Typography variant="h6" fontWeight="bold">
                Organizational Scorecard Structure
              </Typography>
              <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  {searchTerm 
                    ? `${filteredHierarchy.length} matching scorecard${filteredHierarchy.length !== 1 ? 's' : ''}`
                    : `${filteredHierarchy.length} top-level scorecard${filteredHierarchy.length !== 1 ? 's' : ''}`
                  }
                </Typography>
              </Box>
            </Box>

            {/* Search Section */}
            <Box sx={{ 
              mb: 3, 
              width: "100%"
            }}>
              <TextField
                placeholder="Search scorecards, employees, deadlines, descriptions..."
                value={searchTerm}
                onChange={handleSearchChange}
                size="small"
                fullWidth
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                  endAdornment: searchTerm && (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={handleClearSearch}
                        edge="end"
                        aria-label="clear search"
                      >
                        <ClearIcon />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                  }
                }}
              />
            </Box>

            {/* Hierarchy Content */}
            <Box sx={{ minHeight: 400 }}>
              {filteredHierarchy.length === 0 ? (
                <Box sx={{ 
                  textAlign: 'center', 
                  py: 8,
                  color: 'text.secondary'
                }}>
                  <AssessmentIcon sx={{ fontSize: 64, mb: 2, opacity: 0.3 }} />
                  <Typography variant="h6" sx={{ mb: 1 }}>
                    {searchTerm ? 'No scorecards found' : 'No scorecards available'}
                  </Typography>
                  <Typography variant="body2">
                    {searchTerm 
                      ? 'Try adjusting your search terms' 
                      : 'Create your first scorecard to see the hierarchy'
                    }
                  </Typography>
                </Box>
              ) : (
                <Box>
                  {filteredHierarchy.map(scorecard => renderScorecardItem(scorecard, 0))}
                </Box>
              )}
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default ScorecardHierarchy;