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
  Button,
  LinearProgress,
  TableSortLabel,
  CircularProgress,
  TextField,
  TablePagination,
  InputAdornment,
  Breadcrumbs,
  Link,
  Avatar,
  Tooltip,
  IconButton,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import HomeIcon from "@mui/icons-material/Home";
import AssessmentIcon from "@mui/icons-material/Assessment";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import { useNavigate } from "react-router-dom";
import { AxiosInstance } from "../utils/AxiosInstance";
import DeleteConfirmationDialog from "./DeleteConfirmationDialog";
import ProgressModal from "./ProgressModal";
import SuccessErrorModal from "./SuccessErrorModal";
import debounce from "lodash/debounce";

const Scorecards = () => {
  const navigate = useNavigate();
  const axios = AxiosInstance();
  const [scorecards, setScorecards] = useState([]);
  
  // Default fallback headers
  const defaultHeaders = [
    { id: "scorecardCode", label: "Scorecard Code" },
    { id: "strategies", label: "Strategies/Tactics" },
    { id: "measures", label: "Measures" },
    { id: "deadline", label: "Deadline" },
    { id: "points", label: "Points" },
    { id: "weight", label: "Weight (%)" },
    { id: "actions", label: "Actions" }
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

  // State for dialogs
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [successErrorModal, setSuccessErrorModal] = useState({
    open: false,
    type: "",
    message: "",
  });
  const [selectedScorecard, setSelectedScorecard] = useState(null);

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
        
        const finalHeaders = [
          ...headersResponse.data.data,
          { id: "actions", label: "Actions" },
        ];
        
        setTableHeaders(finalHeaders);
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

    fetchHeaders();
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

          console.log("🔍 DEBUG: fetchScorecards - Request params:", params);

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

  useEffect(() => {
    debouncedFetchScorecards(searchTerm, page, rowsPerPage, sortField, sortOrder);
  }, [searchTerm, page, rowsPerPage, sortField, sortOrder, debouncedFetchScorecards]);

  // Combine loading states
  const isLoading = headersLoading || scorecardsLoading;

  // Action handlers using scorecard_unique_id
  const handleView = (scorecardUniqueId) => {
    navigate(`/scorecards/view/${scorecardUniqueId}`);
  };

  const handleEdit = (scorecardUniqueId) => {
    navigate(`/scorecards/edit/${scorecardUniqueId}`);
  };

  const handleDelete = (scorecardUniqueId) => {
    const scorecard = scorecards.find(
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

      setScorecards((prev) =>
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
      setTotalRows((prev) => prev - 1);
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

  const handleAdd = () => {
    navigate("/scorecards/add");
  };

  const handleViewHierarchy = () => {
    navigate("/scorecards/hierarchy");
  };

  // Pagination handlers
  const handleChangePage = (event, newPage) => {
    console.log("🔍 DEBUG: Page changed", {
      oldPage: page,
      newPage: newPage
    });
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    console.log("🔍 DEBUG: Rows per page changed", {
      oldRowsPerPage: rowsPerPage,
      newRowsPerPage: newRowsPerPage
    });
    setRowsPerPage(newRowsPerPage);
    setPage(0); // Reset to first page when changing rows per page
  };

  // Search handler
  const handleSearchChange = (event) => {
    const newSearchTerm = event.target.value;
    console.log("🔍 DEBUG: Search changed", {
      oldSearchTerm: searchTerm,
      newSearchTerm: newSearchTerm
    });
    setSearchTerm(newSearchTerm);
    setPage(0); // Reset to first page when searching
  };

  // Helper function to map header id to scorecard data key
  const getDataForHeader = (headerId, scorecard) => {
    if (headerId === "actions") return null; // Actions column is handled separately
    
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

  // Get field ID for sorting based on header ID and template structure
  const getFieldIdForSorting = (headerId) => {
    // Don't sort actions column
    if (headerId === "actions") {
      return null;
    }
    
    // Handle scorecard code separately
    if (headerId === "scorecardCode") {
      return "scorecard_code";
    }
    
    // For template-based fields, we need to map to the field order in the template
    // The backend expects numeric field IDs (0, 1, 2, etc.) based on template order
    const fieldOrder = {
      strategies: 1,       // Strategies/Tactics
      measures: 2,         // Measures  
      deadline: 3,         // Deadline
      points: 4,           // Points
      weight: 5,           // Weight (%)
    };
    
    const fieldIndex = fieldOrder[headerId];
    if (fieldIndex !== undefined) {
      return fieldIndex.toString(); // Backend expects string field IDs
    }
    
    console.warn("🔍 DEBUG: Unknown field for sorting", headerId);
    return null;
  };

  // Sorting logic
  const handleSort = (field) => {
    if (field === "actions") return; // Don't sort actions column
    
    const dataKey = getFieldIdForSorting(field);
    console.log("🔍 DEBUG: handleSort called", {
      field,
      dataKey,
      currentSortField: sortField,
      currentSortOrder: sortOrder,
      tableHeaders
    });
    
    if (!dataKey) {
      console.warn("🔍 DEBUG: No field ID found for sorting", field);
      return; // Skip if no field ID found
    }
    
    const isAsc = sortField === dataKey && sortOrder === "asc";
    const newSortOrder = isAsc ? "desc" : "asc";
    
    console.log("🔍 DEBUG: Setting sort parameters", {
      sortField: dataKey,
      sortOrder: newSortOrder
    });
    
    setSortField(dataKey);
    setSortOrder(newSortOrder);
    setPage(0); // Reset to first page when sorting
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
          <Typography color="text.primary" sx={{ display: 'flex', alignItems: 'center' }}>
            <AssessmentIcon sx={{ mr: 0.5 }} fontSize="small" />
            Scorecards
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
            <AssessmentIcon fontSize="large" />
          </Avatar>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="primary.main">
              Scorecards
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Manage performance scorecards and strategic objectives
            </Typography>
          </Box>
        </Box>

        <Box sx={{ mt: 4 }}>
          {/* Scorecards Table Section */}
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
                  Scorecards List
                </Typography>
                <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    {totalRows} total scorecards
                  </Typography>
                </Box>
              </Box>

              {/* Search and Add Section */}
              <Box sx={{ 
                mb: 3, 
                display: "flex", 
                justifyContent: "space-between", 
                alignItems: "center", 
                flexWrap: "wrap", 
                gap: 2
              }}>
                <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                  <Button
                    variant="contained"
                    color="secondary"
                    onClick={handleAdd}
                    startIcon={<AddIcon />}
                    sx={{
                      "&:focus": { outline: "none" },
                      "&:hover": { 
                        backgroundColor: "#8FD357",
                        transform: "translateY(-1px)",
                        boxShadow: "0 4px 8px rgba(0,0,0,0.2)"
                      },
                      fontWeight: 600,
                      textTransform: "none",
                      fontSize: "0.9rem",
                      padding: "8px 20px",
                      borderRadius: "6px",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                      transition: "all 0.2s ease-in-out",
                      minWidth: "140px",
                      height: "40px"
                    }}
                  >
                    ADD SCORECARD
                  </Button>

                  <Button
                    variant="outlined"
                    color="primary"
                    onClick={handleViewHierarchy}
                    startIcon={<AccountTreeIcon />}
                    sx={{
                      "&:focus": { outline: "none" },
                      "&:hover": { 
                        backgroundColor: "primary.50",
                        transform: "translateY(-1px)",
                        boxShadow: "0 4px 8px rgba(0,0,0,0.2)"
                      },
                      fontWeight: 600,
                      textTransform: "none",
                      fontSize: "0.9rem",
                      padding: "8px 20px",
                      borderRadius: "6px",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                      transition: "all 0.2s ease-in-out",
                      minWidth: "180px",
                      height: "40px"
                    }}
                  >
                    VIEW HIERARCHICAL DISPLAY
                  </Button>
                </Box>
                
                <TextField
                  placeholder="Search scorecards..."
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
                                <TableSortLabel
                                  active={sortField === getFieldIdForSorting(header.id)}
                                  direction={sortField === getFieldIdForSorting(header.id) ? sortOrder : "asc"}
                                  onClick={() => handleSort(header.id)}
                                  hideSortIcon={header.id === "actions"}
                                >
                                  {header.label}
                                </TableSortLabel>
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
                            {tableHeaders.map((header) =>
                              header.id === "actions" ? (
                                <TableCell key={header.id}>
                                  <Box sx={{ display: 'flex', gap: 1 }}>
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
                                  </Box>
                                </TableCell>
                              ) : (
                                <TableCell key={header.id}>
                                  {getDataForHeader(header.id, scorecard)}
                                </TableCell>
                              )
                            )}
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
                                Create your first scorecard to get started.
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
        </Box>
      </Box>
      
      <DeleteConfirmationDialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        data={selectedScorecard?.scorecard_code || "this scorecard"}
      />
      <ProgressModal
        open={progressModalOpen}
        message="Deleting scorecard... Please wait..."
      />
      <SuccessErrorModal
        open={successErrorModal.open}
        onClose={handleSuccessErrorClose}
        type={successErrorModal.type}
        message={successErrorModal.message}
      />
    </Box>
  );
};

export default Scorecards;
