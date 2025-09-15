import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  LinearProgress,
  TableSortLabel,
  CircularProgress,
  TextField,
  TablePagination,
  InputAdornment,
  Breadcrumbs,
  Link,
  Avatar,
  Button,
  IconButton,
  Tabs,
  Tab,
  Card,
  CardContent,
  Tooltip,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import HomeIcon from "@mui/icons-material/Home";
import AssessmentIcon from "@mui/icons-material/Assessment";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import GradeIcon from "@mui/icons-material/Grade";
import { useNavigate } from "react-router-dom";
import { AxiosInstance } from "../utils/AxiosInstance";
import debounce from "lodash/debounce";
import AssignChildScorecardsDialog from "./AssignChildScorecardsDialog";
import DeleteConfirmationDialog from "./DeleteConfirmationDialog";
import ProgressModal from "./ProgressModal";
import SuccessErrorModal from "./SuccessErrorModal";

const MyScorecards = () => {
  const navigate = useNavigate();
  const axios = AxiosInstance();
  const [scorecards, setScorecards] = useState([]);
  const [teamScorecards, setTeamScorecards] = useState([]);
  const [activeTab, setActiveTab] = useState(0);
  
  // Default fallback headers
  const defaultHeaders = [
    { id: "scorecardCode", label: "Scorecard Code" },
    { id: "strategies", label: "Strategies/Tactics" },
    { id: "measures", label: "Measures" },
    { id: "deadline", label: "Deadline" },
    { id: "points", label: "Points" },
    { id: "weight", label: "Weight (%)" },
    { id: "assign", label: "Assign" },
  ];

  // Headers for team scorecards (without strategies/measures columns, with action column)
  const teamHeaders = [
    { id: "scorecardCode", label: "Scorecard Code" },
    { id: "deadline", label: "Deadline" },
    { id: "points", label: "Points" },
    { id: "weight", label: "Weight (%)" },
    { id: "assignedEmployee", label: "Assigned Employee" },
    { id: "parentScorecard", label: "Parent Scorecard" },
    { id: "actions", label: "Actions" },
  ];

  // Initialize with default headers to ensure table always displays
  const [tableHeaders, setTableHeaders] = useState(defaultHeaders);
  const [headersLoading, setHeadersLoading] = useState(true);
  const [scorecardsLoading, setScorecardsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [headersError, setHeadersError] = useState(null);
  const [sortField, setSortField] = useState("");
  const [sortOrder, setSortOrder] = useState("asc");

  // Pagination state
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalRows, setTotalRows] = useState(0);

  // Search state
  const [searchTerm, setSearchTerm] = useState("");

  // Dialog state
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedScorecard, setSelectedScorecard] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [successErrorModal, setSuccessErrorModal] = useState({
    open: false,
    type: "",
    message: "",
  });

  // Team scorecards state
  const [teamScorecardsLoading, setTeamScorecardsLoading] = useState(false);
  const [teamScorecardsError, setTeamScorecardsError] = useState(null);
  const [teamTotalRows, setTeamTotalRows] = useState(0);
  const [teamPage, setTeamPage] = useState(0);
  const [teamRowsPerPage, setTeamRowsPerPage] = useState(10);
  const [teamSearchTerm, setTeamSearchTerm] = useState("");
  const [teamSortField, setTeamSortField] = useState("");
  const [teamSortOrder, setTeamSortOrder] = useState("asc");

  // Employees state for displaying assigned employee names
  const [employees, setEmployees] = useState([]);
  
  // Parent scorecards state for displaying parent scorecard codes
  const [parentScorecards, setParentScorecards] = useState([]);

  const safeRequest = async (fn) => {
    try {
      return await fn();
    } catch (err) {
      // 401 errors are now handled centrally in AxiosInstance
      throw err;
    }
  };

  // Fetch table headers
  useEffect(() => {
    const fetchHeaders = async () => {
      setHeadersLoading(true);
      try {
        const headersResponse = await safeRequest(() =>
          axios.get("/scorecards/tableHeaders.json")
        );
        
        if (!headersResponse.data.success) {
          throw new Error(
            headersResponse.data.message || "Failed to fetch table headers"
          );
        }
        
                 const finalHeaders = headersResponse.data.data;
         
         // Add the assign column to the headers from backend
         const headersWithAssign = [...finalHeaders, { id: "assign", label: "Assign" }];
         
         setTableHeaders(headersWithAssign);
        setHeadersError(null);
      } catch (error) {
        console.error("Error fetching headers:", error);
        setHeadersError(
          error.message || "Failed to load table headers. Please try again."
        );
        // Use default headers as fallback - table will still display
        setTableHeaders(defaultHeaders);
      } finally {
        setHeadersLoading(false);
      }
    };

    const fetchEmployees = async () => {
      try {
        const employeesResponse = await safeRequest(() =>
          axios.get("/employees/getEmployees.json")
        );
        
        if (employeesResponse.data.success) {
          setEmployees(employeesResponse.data.data || []);
        } else {
          console.error("Failed to fetch employees:", employeesResponse.data.message);
        }
      } catch (error) {
        console.error("Error fetching employees:", error);
      }
    };

    const fetchParentScorecards = async () => {
      try {
        console.log("🔍 DEBUG: Fetching parent scorecards...");
        const parentScorecardsResponse = await safeRequest(() =>
          axios.get("/scorecards/getMyScorecardsData.json", { 
            params: { page: 1, limit: 1000 } // Get all parent scorecards
          })
        );
        
        console.log("🔍 DEBUG: Parent scorecards response", parentScorecardsResponse.data);
        
        if (parentScorecardsResponse.data.success) {
          const records = parentScorecardsResponse.data.data.records || [];
          console.log("🔍 DEBUG: Setting parent scorecards", records);
          setParentScorecards(records);
        } else {
          console.error("Failed to fetch parent scorecards:", parentScorecardsResponse.data.message);
        }
      } catch (error) {
        console.error("Error fetching parent scorecards:", error);
      }
    };

    fetchHeaders();
    fetchEmployees();
    fetchParentScorecards();
  }, []);

  const debouncedFetchScorecards = useCallback(
    debounce((searchValue, page, rowsPerPage, sortField, sortOrder) => {
      const fetchScorecards = async () => {
        setScorecardsLoading(true);
        try {
          const params = {
            page: page + 1, // Backend expects 1-based pagination
            limit: rowsPerPage,
            search: searchValue,
            sortField: sortField,
            sortOrder: sortOrder,
          };

          console.log("🔍 DEBUG: MyScorecards fetchScorecards - Request params:", params);

          const scorecardsResponse = await safeRequest(() =>
            axios.get("/scorecards/getMyScorecardsData.json", { params })
          );
          
          if (!scorecardsResponse.data.success) {
            throw new Error(
              scorecardsResponse.data.message || "Failed to fetch scorecards"
            );
          }
          
          const records = scorecardsResponse.data.data.records || scorecardsResponse.data.data;
          
          setScorecards(records);
          setTotalRows(scorecardsResponse.data.data.total || records?.length || 0);
          setError(null);
        } catch (error) {
          console.error("Error fetching scorecards:", error);
          setError(
            error.message || "Failed to load scorecards. Please try again."
          );
          setScorecards([]);
          setTotalRows(0);
        } finally {
          setScorecardsLoading(false);
        }
      };
      fetchScorecards();
    }, 500),
    []
  );

  const debouncedFetchTeamScorecards = useCallback(
    debounce((searchValue, page, rowsPerPage, sortField, sortOrder) => {
      const fetchTeamScorecards = async () => {
        setTeamScorecardsLoading(true);
        try {
          const params = {
            page: page + 1, // Backend expects 1-based pagination
            limit: rowsPerPage,
            search: searchValue,
            sortField: sortField,
            sortOrder: sortOrder,
          };

          console.log("🔍 DEBUG: MyScorecards fetchTeamScorecards - Request params:", params);

          const teamScorecardsResponse = await safeRequest(() =>
            axios.get("/scorecards/getMyTeamScorecardsData.json", { params })
          );
          
          if (!teamScorecardsResponse.data.success) {
            throw new Error(
              teamScorecardsResponse.data.message || "Failed to fetch team scorecards"
            );
          }
          
          const records = teamScorecardsResponse.data.data.records || teamScorecardsResponse.data.data;
          
          setTeamScorecards(records);
          setTeamTotalRows(teamScorecardsResponse.data.data.total || records?.length || 0);
          setTeamScorecardsError(null);
        } catch (error) {
          console.error("Error fetching team scorecards:", error);
          setTeamScorecardsError(
            error.message || "Failed to load team scorecards. Please try again."
          );
          setTeamScorecards([]);
          setTeamTotalRows(0);
        } finally {
          setTeamScorecardsLoading(false);
        }
      };
      fetchTeamScorecards();
    }, 500),
    []
  );

  useEffect(() => {
    if (activeTab === 0) {
      debouncedFetchScorecards(searchTerm, page, rowsPerPage, sortField, sortOrder);
    }
  }, [searchTerm, page, rowsPerPage, sortField, sortOrder, debouncedFetchScorecards, activeTab]);

  useEffect(() => {
    if (activeTab === 1) {
      debouncedFetchTeamScorecards(teamSearchTerm, teamPage, teamRowsPerPage, teamSortField, teamSortOrder);
    }
  }, [teamSearchTerm, teamPage, teamRowsPerPage, teamSortField, teamSortOrder, debouncedFetchTeamScorecards, activeTab]);

  // Fetch parent scorecards when team scorecards change
  useEffect(() => {
    if (teamScorecards.length > 0) {
      const fetchParentScorecardsForTeam = async () => {
        try {
          console.log("🔍 DEBUG: Fetching parent scorecards for team scorecards...");
          const parentScorecardsResponse = await safeRequest(() =>
            axios.get("/scorecards/getMyScorecardsData.json", { 
              params: { page: 1, limit: 1000 } // Get all parent scorecards
            })
          );
          
          console.log("🔍 DEBUG: Parent scorecards response for team", parentScorecardsResponse.data);
          
          if (parentScorecardsResponse.data.success) {
            const records = parentScorecardsResponse.data.data.records || [];
            console.log("🔍 DEBUG: Setting parent scorecards for team", records);
            setParentScorecards(records);
          } else {
            console.error("Failed to fetch parent scorecards for team:", parentScorecardsResponse.data.message);
          }
        } catch (error) {
          console.error("Error fetching parent scorecards for team:", error);
        }
      };

      fetchParentScorecardsForTeam();
    }
  }, [teamScorecards]);

  // Combine loading states
  const isLoading = headersLoading || (activeTab === 0 ? scorecardsLoading : teamScorecardsLoading);

  // Tab change handler
  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    // Reset pagination and search when switching tabs
    if (newValue === 0) {
      setPage(0);
      setSearchTerm("");
    } else {
      setTeamPage(0);
      setTeamSearchTerm("");
    }
  };

  // Pagination handlers
  const handleChangePage = (event, newPage) => {
    console.log("🔍 DEBUG: MyScorecards Page changed", {
      oldPage: page,
      newPage: newPage
    });
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    console.log("🔍 DEBUG: MyScorecards Rows per page changed", {
      oldRowsPerPage: rowsPerPage,
      newRowsPerPage: newRowsPerPage
    });
    setRowsPerPage(newRowsPerPage);
    setPage(0); // Reset to first page when changing rows per page
  };

  // Team scorecards pagination handlers
  const handleTeamChangePage = (event, newPage) => {
    console.log("🔍 DEBUG: MyTeamScorecards Page changed", {
      oldPage: teamPage,
      newPage: newPage
    });
    setTeamPage(newPage);
  };

  const handleTeamChangeRowsPerPage = (event) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    console.log("🔍 DEBUG: MyTeamScorecards Rows per page changed", {
      oldRowsPerPage: teamRowsPerPage,
      newRowsPerPage: newRowsPerPage
    });
    setTeamRowsPerPage(newRowsPerPage);
    setTeamPage(0); // Reset to first page when changing rows per page
  };

  // Search handler for My Scorecards
  const handleSearchChange = (event) => {
    const newSearchTerm = event.target.value;
    console.log("🔍 DEBUG: MyScorecards Search changed", {
      oldSearchTerm: searchTerm,
      newSearchTerm: newSearchTerm
    });
    setSearchTerm(newSearchTerm);
    setPage(0); // Reset to first page when searching
  };

  // Search handler for Team Scorecards
  const handleTeamSearchChange = (event) => {
    const newSearchTerm = event.target.value;
    console.log("🔍 DEBUG: MyTeamScorecards Search changed", {
      oldSearchTerm: teamSearchTerm,
      newSearchTerm: newSearchTerm
    });
    setTeamSearchTerm(newSearchTerm);
    setTeamPage(0); // Reset to first page when searching
  };

  // Helper function to get employee name by username
  const getEmployeeName = (username) => {
    if (!username || !employees.length) return "N/A";
    
    const employee = employees.find(emp => emp.username === username);
    return employee ? `${employee.first_name} ${employee.last_name}` : "Unknown Employee";
  };

  // Helper function to get parent scorecard code by ID
  const getParentScorecardCode = (parentScorecardId) => {
    console.log("🔍 DEBUG: getParentScorecardCode called", {
      parentScorecardId,
      parentScorecardsLength: parentScorecards.length,
      parentScorecards: parentScorecards
    });
    
    if (!parentScorecardId || !parentScorecards.length) {
      console.log("🔍 DEBUG: No parent scorecard ID or no parent scorecards available");
      return "N/A";
    }
    
    const parentScorecard = parentScorecards.find(scorecard => 
      scorecard.answer_id == parentScorecardId || scorecard.answer_id === parentScorecardId
    );
    console.log("🔍 DEBUG: Parent scorecard lookup result", {
      found: !!parentScorecard,
      parentScorecard: parentScorecard
    });
    
    return parentScorecard ? parentScorecard.scorecard_code : "Unknown Parent";
  };

  // Helper function to map header id to scorecard data key
  const getDataForHeader = (headerId, scorecard) => {
    // Extract data from the JSON answers field
    const answers = scorecard.answers || {};
    
    // Since the data is stored with timestamp keys, we need to get the values by index
    // The order should match the template structure: Code, Strategies/Tactics, Measures, Deadline, Points, Weight (%)
    const answerKeys = Object.keys(answers);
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
    
    // Handle special cases first
    if (headerId === "assignedEmployee") {
      return getEmployeeName(scorecard.assigned_employee_username);
    }
    
    if (headerId === "parentScorecard") {
      console.log("🔍 DEBUG: Getting parent scorecard for scorecard", {
        scorecard: scorecard,
        parent_scorecard_id: scorecard.parent_scorecard_id
      });
      return getParentScorecardCode(scorecard.parent_scorecard_id);
    }
    
    const fieldIndex = fieldOrder[headerId];
    
    if (fieldIndex !== undefined && answerKeys[fieldIndex]) {
      const fieldKey = answerKeys[fieldIndex];
      value = answers[fieldKey];
    }
    
    return value;
  };

  // Mapping between header IDs and actual field IDs for sorting
  const headerIdToDataKey = {
    scorecardCode: "scorecard_code",
    strategies: null, // Will be set dynamically
    measures: null,   // Will be set dynamically
    deadline: null,   // Will be set dynamically
    points: null,     // Will be set dynamically
    weight: null,     // Will be set dynamically
  };

  // Get field ID for sorting based on header ID and template structure
  const getFieldIdForSorting = (headerId) => {
    if (headerId === "scorecardCode") {
      return "scorecard_code";
    }
    
    // Get the field ID from the template structure
    if (tableHeaders && tableHeaders.length > 0) {
      const header = tableHeaders.find(h => h.id === headerId);
      console.log("🔍 DEBUG: MyScorecards getFieldIdForSorting", {
        headerId,
        header,
        tableHeaders
      });
      
      if (header && header.fieldId) {
        return header.fieldId;
      }
    }
    
    console.warn("🔍 DEBUG: MyScorecards - No field ID found", {
      headerId,
      tableHeaders
    });
    
    return null;
  };

  // Sorting logic
  const handleSort = (field) => {
    if (field === "assign") return; // Don't sort assign column
    
    const dataKey = getFieldIdForSorting(field);
    console.log("🔍 DEBUG: MyScorecards handleSort called", {
      field,
      dataKey,
      currentSortField: sortField,
      currentSortOrder: sortOrder,
      tableHeaders
    });
    
    if (!dataKey) {
      console.warn("🔍 DEBUG: MyScorecards - No field ID found for sorting", field);
      return; // Skip if no field ID found
    }
    
    const isAsc = sortField === dataKey && sortOrder === "asc";
    const newSortOrder = isAsc ? "desc" : "asc";
    
    console.log("🔍 DEBUG: MyScorecards - Setting sort parameters", {
      sortField: dataKey,
      sortOrder: newSortOrder
    });
    
    setSortField(dataKey);
    setSortOrder(newSortOrder);
    setPage(0); // Reset to first page when sorting
  };

  const handleTeamSort = (field) => {
    if (field === "assignedEmployee" || field === "parentScorecard" || field === "actions") return; // Don't sort assigned employee, parent scorecard, or actions columns
    
    const dataKey = getFieldIdForSorting(field);
    console.log("🔍 DEBUG: MyTeamScorecards handleSort called", {
      field,
      dataKey,
      currentSortField: teamSortField,
      currentSortOrder: teamSortOrder,
      teamHeaders
    });
    
    if (!dataKey) {
      console.warn("🔍 DEBUG: MyTeamScorecards - No field ID found for sorting", field);
      return; // Skip if no field ID found
    }
    
    const isAsc = teamSortField === dataKey && teamSortOrder === "asc";
    const newSortOrder = isAsc ? "desc" : "asc";
    
    console.log("🔍 DEBUG: MyTeamScorecards - Setting sort parameters", {
      sortField: dataKey,
      sortOrder: newSortOrder
    });
    
    setTeamSortField(dataKey);
    setTeamSortOrder(newSortOrder);
    setTeamPage(0); // Reset to first page when sorting
  };

  // Handle assign button click
  const handleAssign = (scorecard) => {
    setSelectedScorecard(scorecard);
    setAssignDialogOpen(true);
  };

  // Handle dialog close
  const handleDialogClose = (success) => {
    setAssignDialogOpen(false);
    setSelectedScorecard(null);
    if (success) {
      // Refresh the scorecards data
      debouncedFetchScorecards(searchTerm, page, rowsPerPage, sortField, sortOrder);
    }
  };

  // Action handlers for team scorecards
  const handleView = (scorecardUniqueId) => {
    navigate(`/scorecards/view/${scorecardUniqueId}`, { 
      state: { from: 'my-team-scorecards' } 
    });
  };

  const handleEdit = (scorecardUniqueId) => {
    navigate(`/scorecards/edit/${scorecardUniqueId}`, { 
      state: { from: 'my-team-scorecards' } 
    });
  };

  const handleDelete = (scorecardUniqueId) => {
    const scorecard = teamScorecards.find(
      (sc) => sc.scorecard_unique_id === scorecardUniqueId
    );
    setSelectedScorecard(scorecard);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    setDeleteDialogOpen(false);
    setProgressModalOpen(true);

    try {
      const response = await safeRequest(() =>
        axios.post("/scorecards/deleteScorecard.json", {
          scorecard_unique_id: selectedScorecard.scorecard_unique_id,
        })
      );
      if (!response.data.success) {
        throw new Error(response.data.message || "Failed to delete scorecard");
      }

      setTeamScorecards((prev) =>
        prev.filter(
          (sc) => sc.scorecard_unique_id !== selectedScorecard.scorecard_unique_id
        )
      );

      setSuccessErrorModal({
        open: true,
        type: "success",
        message: `Scorecard ${
          selectedScorecard.scorecard_code || "N/A"
        } deleted successfully!`,
      });
      setTeamTotalRows((prev) => prev - 1);
    } catch (error) {
      console.error("Error deleting scorecard:", error);
      setSuccessErrorModal({
        open: true,
        type: "error",
        message:
          error.message || "Failed to delete scorecard. Please try again.",
      });
    } finally {
      setProgressModalOpen(false);
      setSelectedScorecard(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setSelectedScorecard(null);
  };

  const handleSuccessErrorClose = () => {
    setSuccessErrorModal({ open: false, type: "", message: "" });
  };

  const handleEvaluate = (scorecardUniqueId) => {
    console.log("handleEvaluate called with scorecardUniqueId:", scorecardUniqueId);
    console.log("Navigating to:", `/scorecards/evaluate/${scorecardUniqueId}`);
    navigate(`/scorecards/evaluate/${scorecardUniqueId}`, { 
      state: { from: 'my-team-scorecards' } 
    });
  };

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
            Scorecard Management
          </Link>
          <Typography color="text.primary" sx={{ display: 'flex', alignItems: 'center' }}>
            <AssessmentIcon sx={{ mr: 0.5 }} fontSize="small" />
            My Scorecards
          </Typography>
        </Breadcrumbs>

        {/* Header Card with Tabs */}
        <Box sx={{ 
          bgcolor: 'white',
          borderRadius: 2,
          boxShadow: 1,
          mb: 4,
          overflow: 'hidden'
        }}>
          {/* Header Section */}
          <Box sx={{ p: 3, pb: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 56, height: 56 }}>
                <AssessmentIcon fontSize="large" />
              </Avatar>
              <Box>
                <Typography variant="h4" fontWeight="bold" color="primary.main">
                  My Scorecards
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  View your personal scorecards and team scorecards
                </Typography>
              </Box>
            </Box>
          </Box>
          
          {/* Tabs Section */}
          <Box sx={{ mt: 2 }}>
            <Tabs
              value={activeTab}
              onChange={handleTabChange}
              sx={{ 
                borderBottom: 1, 
                borderColor: 'divider',
                px: 3
              }}
            >
              <Tab 
                label="My Scorecards" 
                sx={{ 
                  textTransform: 'none',
                  fontWeight: activeTab === 0 ? 600 : 400,
                  minHeight: 48
                }} 
              />
              <Tab 
                label="My Team Scorecards" 
                sx={{ 
                  textTransform: 'none',
                  fontWeight: activeTab === 1 ? 600 : 400,
                  minHeight: 48
                }} 
              />
            </Tabs>
          </Box>
        </Box>

        <Box>
          {/* Tab Content */}
          {activeTab === 0 && (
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
                    My Scorecards List
                  </Typography>
                  <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      {totalRows} total scorecards
                    </Typography>
                  </Box>
                </Box>

              {/* Search Section */}
              <Box sx={{ 
                mb: 3, 
                display: "flex", 
                justifyContent: "flex-end", 
                alignItems: "center", 
                flexWrap: "wrap", 
                gap: 2
              }}>
                <TextField
                  placeholder="Search my scorecards..."
                  value={searchTerm}
                  onChange={handleSearchChange}
                  size="small"
                  sx={{ minWidth: 250 }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  }}
                />
              </Box>

              <Box sx={{ overflowX: "auto" }}>
                <TableContainer component={Paper} sx={{ boxShadow: 'none' }}>
                  <Table sx={{ minWidth: 650 }}>
                    <TableHead>
                      <TableRow sx={{ bgcolor: 'grey.50' }}>
                        {headersLoading ? (
                          <TableCell colSpan={tableHeaders.length} align="center">
                            <CircularProgress size={20} /> Loading headers...
                          </TableCell>
                        ) : (
                                                     <>
                             {tableHeaders.map((header) => (
                               <TableCell key={header.id} align="left" sx={{ fontWeight: 'bold', fontSize: '0.9rem' }}>
                                 {header.id === "assign" ? (
                                   header.label
                                 ) : (
                                   <TableSortLabel
                                     active={sortField === (headerIdToDataKey[header.id] || header.id)}
                                     direction={sortField === (headerIdToDataKey[header.id] || header.id) ? sortOrder : "asc"}
                                     onClick={() => handleSort(header.id)}
                                   >
                                     {header.label}
                                   </TableSortLabel>
                                 )}
                               </TableCell>
                             ))}
                           </>
                        )}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {scorecardsLoading ? (
                        <TableRow>
                          <TableCell colSpan={tableHeaders.length} align="center">
                            <CircularProgress size={20} /> Loading scorecards...
                          </TableCell>
                        </TableRow>
                      ) : error ? (
                        <TableRow>
                          <TableCell colSpan={tableHeaders.length} align="center">
                            <Typography>
                              {error}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ) : scorecards.length > 0 ? (
                        scorecards.map((scorecard) => (
                          <TableRow
                            key={scorecard.scorecard_unique_id}
                            sx={{ 
                              "&:last-child td, &:last-child th": { border: 0 },
                              '&:hover': { bgcolor: 'grey.50' }
                            }}
                          >
                                                         {tableHeaders.map((header) => (
                               <TableCell key={header.id}>
                                 {header.id === "assign" ? (
                                   <Button
                                     variant="contained"
                                     size="small"
                                     startIcon={<PersonAddIcon />}
                                     onClick={() => handleAssign(scorecard)}
                                     sx={{
                                       bgcolor: 'primary.main',
                                       '&:hover': {
                                         bgcolor: 'primary.dark',
                                       },
                                     }}
                                   >
                                     Assign
                                   </Button>
                                 ) : (
                                   getDataForHeader(header.id, scorecard)
                                 )}
                               </TableCell>
                             ))}
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={tableHeaders.length} align="center">
                            <Box sx={{ 
                              textAlign: 'center', 
                              py: 4,
                              color: 'text.secondary'
                            }}>
                              <AssessmentIcon sx={{ fontSize: 60, mb: 2, opacity: 0.5 }} />
                              <Typography variant="h6" gutterBottom>
                                No Scorecards Found
                              </Typography>
                              <Typography variant="body2">
                                You don't have any scorecards assigned to you yet.
                              </Typography>
                            </Box>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                
                <TablePagination
                  component="div"
                  count={totalRows}
                  page={page}
                  onPageChange={handleChangePage}
                  rowsPerPage={rowsPerPage}
                  onRowsPerPageChange={handleChangeRowsPerPage}
                  rowsPerPageOptions={[5, 10, 25, 50]}
                  labelRowsPerPage="Rows per page:"
                  labelDisplayedRows={({ from, to, count }) =>
                    `${from}-${to} of ${count !== -1 ? count : `more than ${to}`}`
                  }
                />
              </Box>
            </Box>
          </Box>
          )}

          {activeTab === 1 && (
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
                    My Team Scorecards List
                  </Typography>
                  <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      {teamTotalRows} total team scorecards
                    </Typography>
                  </Box>
                </Box>

                {/* Search Section */}
                <Box sx={{ 
                  mb: 3, 
                  display: "flex", 
                  justifyContent: "flex-end", 
                  alignItems: "center", 
                  flexWrap: "wrap", 
                  gap: 2
                }}>
                  <TextField
                    placeholder="Search team scorecards..."
                    value={teamSearchTerm}
                    onChange={handleTeamSearchChange}
                    size="small"
                    sx={{ minWidth: 250 }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon />
                        </InputAdornment>
                      ),
                    }}
                  />
                </Box>

                <Box sx={{ overflowX: "auto" }}>
                  <TableContainer component={Paper} sx={{ boxShadow: 'none' }}>
                    <Table sx={{ minWidth: 650 }}>
                      <TableHead>
                        <TableRow sx={{ bgcolor: 'grey.50' }}>
                          {headersLoading ? (
                            <TableCell colSpan={teamHeaders.length} align="center">
                              <CircularProgress size={20} /> Loading headers...
                            </TableCell>
                          ) : (
                            <>
                              {teamHeaders.map((header) => (
                                <TableCell key={header.id} align="left" sx={{ fontWeight: 'bold', fontSize: '0.9rem' }}>
                                  {header.id === "assignedEmployee" || header.id === "parentScorecard" || header.id === "actions" ? (
                                    header.label
                                  ) : (
                                    <TableSortLabel
                                      active={teamSortField === header.id}
                                      direction={teamSortField === header.id ? teamSortOrder : "asc"}
                                      onClick={() => handleTeamSort(header.id)}
                                    >
                                      {header.label}
                                    </TableSortLabel>
                                  )}
                                </TableCell>
                              ))}
                            </>
                          )}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {teamScorecardsLoading ? (
                          <TableRow>
                            <TableCell colSpan={teamHeaders.length} align="center" sx={{ py: 4 }}>
                              <CircularProgress />
                              <Typography variant="body2" sx={{ mt: 1 }}>
                                Loading team scorecards...
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ) : teamScorecardsError ? (
                          <TableRow>
                            <TableCell colSpan={teamHeaders.length} align="center" sx={{ py: 4, color: 'error.main' }}>
                              <Typography variant="body1" color="error">
                                {teamScorecardsError}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ) : teamScorecards.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={teamHeaders.length} align="center" sx={{ py: 4 }}>
                              <Typography variant="body1" color="text.secondary">
                                No team scorecards found
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ) : (
                          teamScorecards.map((scorecard) => (
                            <TableRow key={scorecard.scorecard_unique_id} hover>
                              {teamHeaders.map((header) => (
                                <TableCell key={header.id} align="left">
                                  {header.id === "actions" ? (
                                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                                      <Tooltip title="View Scorecard" arrow>
                                        <IconButton
                                          size="small"
                                          color="primary"
                                          onClick={() => handleView(scorecard.scorecard_unique_id)}
                                          sx={{
                                            '&:hover': {
                                              backgroundColor: 'primary.light',
                                              color: 'white'
                                            }
                                          }}
                                        >
                                          <VisibilityIcon fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                      <Tooltip title="Edit Scorecard" arrow>
                                        <IconButton
                                          size="small"
                                          color="secondary"
                                          onClick={() => handleEdit(scorecard.scorecard_unique_id)}
                                          sx={{
                                            '&:hover': {
                                              backgroundColor: 'secondary.light',
                                              color: 'white'
                                            }
                                          }}
                                        >
                                          <EditIcon fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                      <Tooltip title="Delete Scorecard" arrow>
                                        <IconButton
                                          size="small"
                                          color="error"
                                          onClick={() => handleDelete(scorecard.scorecard_unique_id)}
                                          sx={{
                                            '&:hover': {
                                              backgroundColor: 'error.light',
                                              color: 'white'
                                            }
                                          }}
                                        >
                                          <DeleteIcon fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                      <Tooltip title="Evaluate Scorecard" arrow>
                                        <IconButton
                                          size="small"
                                          color="warning"
                                          onClick={() => handleEvaluate(scorecard.scorecard_unique_id)}
                                          sx={{
                                            '&:hover': {
                                              backgroundColor: 'warning.light',
                                              color: 'white'
                                            }
                                          }}
                                        >
                                          <GradeIcon fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                    </Box>
                                  ) : (
                                    getDataForHeader(header.id, scorecard)
                                  )}
                                </TableCell>
                              ))}
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  
                  <TablePagination
                    component="div"
                    count={teamTotalRows}
                    page={teamPage}
                    onPageChange={handleTeamChangePage}
                    rowsPerPage={teamRowsPerPage}
                    onRowsPerPageChange={handleTeamChangeRowsPerPage}
                    rowsPerPageOptions={[5, 10, 25, 50]}
                    labelRowsPerPage="Rows per page:"
                    labelDisplayedRows={({ from, to, count }) =>
                      `${from}-${to} of ${count !== -1 ? count : `more than ${to}`}`
                    }
                  />
                </Box>
              </Box>
            </Box>
          )}
        </Box>
      </Box>

      {/* Assign Child Scorecards Dialog */}
      <AssignChildScorecardsDialog
        open={assignDialogOpen}
        onClose={handleDialogClose}
        parentScorecard={selectedScorecard}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmationDialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Delete Scorecard"
        message={`Are you sure you want to delete the scorecard "${selectedScorecard?.scorecard_code || 'N/A'}"? This action cannot be undone.`}
      />

      {/* Progress Modal */}
      <ProgressModal
        open={progressModalOpen}
        message="Deleting scorecard..."
      />

      {/* Success/Error Modal */}
      <SuccessErrorModal
        open={successErrorModal.open}
        onClose={handleSuccessErrorClose}
        type={successErrorModal.type}
        message={successErrorModal.message}
      />
    </Box>
  );
};

export default MyScorecards;
