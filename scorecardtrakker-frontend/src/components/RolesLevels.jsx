import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
// useAuth no longer needed - logout handled centrally
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TablePagination,
  Paper,
  TextField,
  InputAdornment,
  Button,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  Breadcrumbs,
  Link,
  Avatar,
  Slide,
  Tooltip,
  IconButton,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import HomeIcon from "@mui/icons-material/Home";
import GroupIcon from "@mui/icons-material/Group";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { AxiosInstance } from "../utils/AxiosInstance";
import SuccessErrorModal from "./SuccessErrorModal";
import DeleteConfirmationDialog from "./DeleteConfirmationDialog";
import ProgressModal from "./ProgressModal";
import CloseIcon from "@mui/icons-material/Close";
import FieldIcon from "@mui/icons-material/Input";

const RoleLevels = () => {
  const axios = AxiosInstance();
  // logout is now handled centrally in AxiosInstance
  const navigate = useNavigate();

  const [roleLevels, setRoleLevels] = useState([]);
  // Default fallback headers
  const defaultHeaders = [
    { id: "level", label: "Level" },
    { id: "rank/order", label: "Rank/Order" },
    { id: "actions", label: "Actions" }
  ];

  // Initialize with default headers to ensure table always displays
  const [tableHeaders, setTableHeaders] = useState(defaultHeaders);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalRows, setTotalRows] = useState(0);
  const [sortField, setSortField] = useState("");
  const [sortOrder, setSortOrder] = useState("asc");
  const [headersLoading, setHeadersLoading] = useState(true);
  const [roleLevelsLoading, setRoleLevelsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [headersError, setHeadersError] = useState(null); // Separate error for headers
  const [openDetailsModal, setOpenDetailsModal] = useState(false);
  const [roleLevelDetails, setRoleLevelDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [templateStructure, setTemplateStructure] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedRoleLevel, setSelectedRoleLevel] = useState(null);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [successErrorModal, setSuccessErrorModal] = useState({
    open: false,
    type: "",
    message: "",
  });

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
          axios.get("/role-levels/table-headers.json")
        );
        if (!headersResponse.data.success) {
          throw new Error(
            headersResponse.data.message || "Failed to fetch table headers"
          );
        }
        setTableHeaders([
          ...headersResponse.data.data,
          { id: "actions", label: "Actions" },
        ]);
        setHeadersError(null); // Clear any previous header errors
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

  // Fetch role levels with pagination, search, and sorting
  useEffect(() => {
    const fetchRoleLevels = async () => {
      setRoleLevelsLoading(true);
      try {
        const params = {
          page: page + 1, // Backend expects 1-based pagination
          limit: rowsPerPage,
          search: searchTerm,
          sort_field: sortField,
          sort_order: sortOrder,
        };

        const response = await safeRequest(() =>
          axios.post("/role-levels/getRoleLevels.json", params)
        );
        
        if (!response.data.success) {
          throw new Error(
            response.data.message || "Failed to fetch role levels"
          );
        }
        
        setRoleLevels(response.data.data || []);
        setTotalRows(response.data.total || response.data.data.length || 0);
        setError(null); // Clear any previous data errors
      } catch (error) {
        console.error("Error fetching role levels:", error);
        setError(
          error.message || "Failed to load role levels. Please try again."
        );
        setRoleLevels([]); // Set empty array on error
        setTotalRows(0);
      } finally {
        setRoleLevelsLoading(false);
      }
    };

    fetchRoleLevels();
  }, [page, rowsPerPage, searchTerm, sortField, sortOrder]);

  // Combine loading states
  const isLoading = headersLoading || roleLevelsLoading;

  const fetchRoleLevelDetails = async (level_unique_id) => {
    setDetailsLoading(true);
    setRoleLevelDetails(null);
    setTemplateStructure(null);
    try {
      // Fetch both template structure and role level details
      const [templateRes, detailsRes] = await Promise.all([
        safeRequest(() => axios.get("/templates-settings/getRoleLevelForm.json")),
        safeRequest(() => axios.post("/role-levels/getRoleLevelDetails.json", {
          level_unique_id,
        }))
      ]);

      if (!templateRes.data.success) {
        throw new Error(templateRes.data.message || "Failed to fetch template structure");
      }

      if (!detailsRes.data.success) {
        throw new Error(detailsRes.data.message || "Failed to fetch role level details");
      }

      // Set template structure
      if (templateRes.data.data.length > 0) {
        setTemplateStructure(templateRes.data.data[0].structure);
      }

      // Set role level details
      setRoleLevelDetails(detailsRes.data.data || {});
    } catch (err) {
      console.error("Error fetching role level details:", err);
      setSuccessErrorModal({ open: true, type: "error", message: err.message });
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleViewDetails = (roleLevel) => {
    setSelectedRoleLevel(roleLevel);
    setOpenDetailsModal(true);
    fetchRoleLevelDetails(roleLevel.level_unique_id);
  };

  const handleEdit = (level_unique_id) => {
    navigate(`/role-levels/edit/${level_unique_id}`);
  };

  const handleDelete = (roleLevel) => {
    setSelectedRoleLevel(roleLevel);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedRoleLevel?.level_unique_id) {
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: "No role level selected.",
      });
      return;
    }

    setDeleteDialogOpen(false);
    setProgressModalOpen(true);

    try {
      const res = await safeRequest(() =>
        axios.post("/role-levels/deleteRoleLevel.json", {
          role_level_id: selectedRoleLevel.level_unique_id,
        })
      );

      if (!res.data.success) {
        throw new Error(res.data.message || "Failed to delete role level");
      }

      setSuccessErrorModal({
        open: true,
        type: "success",
        message: "Role level deleted successfully!",
      });
    } catch (err) {
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: err.message || "Unexpected error occurred",
      });
    } finally {
      setProgressModalOpen(false);
      setSelectedRoleLevel(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setSelectedRoleLevel(null);
  };

  const handleSuccessErrorClose = () => {
    setSuccessErrorModal({ open: false, type: "", message: "" });
  };

  const handleAdd = () => {
    navigate("/role-levels/add-role-level");
  };

  // Pagination handlers
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0); // Reset to first page when changing rows per page
  };

  // Search handler
  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
    setPage(0); // Reset to first page when searching
  };

  // Helper function to map header id to role level data key
  const getDataForHeader = (headerId, roleLevel) => {
    if (headerId === "actions") return null; // Actions column is handled separately
    
    const value = roleLevel?.fields?.[headerId];
    if (!value) return "N/A";
    return typeof value === "object" && value.display ? value.display : value;
  };

  // Sorting logic
  const handleSort = (field) => {
    if (field === "actions") return; // Don't sort actions column
    
    const isAsc = sortField === field && sortOrder === "asc";
    setSortField(field);
    setSortOrder(isAsc ? "desc" : "asc");
    setPage(0); // Reset to first page when sorting
  };

  const getRoleLevelDisplayName = (roleLevel) => {
    const name = getDataForHeader("level", roleLevel);
    return `Role Level (${name})`;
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
            <GroupIcon sx={{ mr: 0.5 }} fontSize="small" />
            Role Levels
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
              Role Levels
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Manage organizational role levels and hierarchies
            </Typography>
          </Box>
        </Box>

        <Box sx={{ mt: 4 }}>
          {/* Role Levels Table Section */}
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
                <GroupIcon color="primary" />
                <Typography variant="h6" fontWeight="bold">
                  Role Levels List
                </Typography>
                <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    {totalRows} total levels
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
                  ADD ROLE LEVEL
                </Button>
                
                <TextField
                  placeholder="Search role levels..."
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
                                  active={sortField === header.id}
                                  direction={sortField === header.id ? sortOrder : "asc"}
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
                      {roleLevelsLoading ? (
                        <TableRow>
                          <TableCell colSpan={tableHeaders.length} align="center">
                            <CircularProgress size={20} /> Loading role levels...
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
                      ) : roleLevels.length > 0 ? (
                        roleLevels.map((roleLevel) => (
                          <TableRow
                            key={roleLevel.level_unique_id}
                            sx={{ 
                              "&:last-child td, &:last-child th": { border: 0 },
                              '&:hover': { bgcolor: 'grey.50' }
                            }}
                          >
                            {tableHeaders.map((header) =>
                              header.id === "actions" ? (
                                <TableCell key={header.id}>
                                  <Box sx={{ display: 'flex', gap: 1 }}>
                                    <Tooltip title="View Details" arrow>
                                      <IconButton
                                        size="small"
                                        color="primary"
                                        onClick={() => handleViewDetails(roleLevel)}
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
                                    <Tooltip title="Edit Role Level" arrow>
                                      <IconButton
                                        size="small"
                                        color="secondary"
                                        onClick={() => handleEdit(roleLevel.level_unique_id)}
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
                                    <Tooltip title="Delete Role Level" arrow>
                                      <IconButton
                                        size="small"
                                        color="error"
                                        onClick={() => handleDelete(roleLevel)}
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
                                  {getDataForHeader(header.id, roleLevel)}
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
                              <GroupIcon sx={{ fontSize: 60, mb: 2, opacity: 0.5 }} />
                              <Typography variant="h6" gutterBottom>
                                No Role Levels Found
                              </Typography>
                              <Typography variant="body2">
                                Create your first role level to get started.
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
        data={selectedRoleLevel ? getRoleLevelDisplayName(selectedRoleLevel) : ""}
      />
      <ProgressModal
        open={progressModalOpen}
        message="Deleting role level... Please wait..."
      />
      <SuccessErrorModal
        open={successErrorModal.open}
        onClose={handleSuccessErrorClose}
        type={successErrorModal.type}
        message={successErrorModal.message}
      />
      <Dialog
        open={openDetailsModal}
        onClose={() => setOpenDetailsModal(false)}
        fullScreen
        TransitionComponent={Slide}
        TransitionProps={{ direction: "up" }}
      >
        <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
          {/* Header */}
          <Box sx={{ 
            p: 2, 
            borderBottom: '1px solid #e0e0e0',
            backgroundColor: '#9c27b0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            minHeight: '64px'
          }}>
            <Typography 
              variant="h6" 
              component="div" 
              sx={{ 
                fontWeight: 600, 
                color: 'white'
              }}
            >
              Role Level Details
            </Typography>
            <Button 
              onClick={() => setOpenDetailsModal(false)}
              variant="text"
              startIcon={<CloseIcon />}
              sx={{ 
                color: 'white',
                '&:hover': { 
                  backgroundColor: 'rgba(255, 255, 255, 0.1)'
                }
              }}
            >
              Close
            </Button>
          </Box>

          {/* Content */}
          <Box sx={{ flex: 1, overflow: 'auto', p: { xs: 2, sm: 3 } }}>
            {detailsLoading ? (
              <Box sx={{ 
                display: 'flex', 
                flexDirection: 'column',
                justifyContent: 'center', 
                alignItems: 'center', 
                py: { xs: 4, sm: 8 },
                px: { xs: 2, sm: 4 }
              }}>
                <Box sx={{ 
                  width: '100%', 
                  maxWidth: 400, 
                  mb: 3,
                  backgroundColor: 'white',
                  borderRadius: 2,
                  p: 3,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                }}>
                  <Typography 
                    variant="h6" 
                    sx={{ 
                      mb: 2, 
                      textAlign: 'center',
                      color: 'text.primary',
                      fontSize: { xs: '1rem', sm: '1.25rem' }
                    }}
                  >
                    Loading Role Level Details
                  </Typography>
                  <LinearProgress 
                    sx={{ 
                      height: 6, 
                      borderRadius: 3,
                      backgroundColor: '#e0e0e0',
                      '& .MuiLinearProgress-bar': {
                        backgroundColor: '#9c27b0',
                        borderRadius: 3
                      }
                    }} 
                  />
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      mt: 2, 
                      textAlign: 'center',
                      color: 'text.secondary',
                      fontSize: { xs: '0.875rem', sm: '1rem' }
                    }}
                  >
                    Please wait while we fetch the details...
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <CircularProgress 
                    size={{ xs: 24, sm: 30 }} 
                    sx={{ color: '#9c27b0' }}
                  />
                  <Typography 
                    sx={{ 
                      fontSize: { xs: '0.875rem', sm: '1rem' },
                      color: 'text.secondary'
                    }}
                  >
                    Processing data...
                  </Typography>
                </Box>
              </Box>
            ) : roleLevelDetails && templateStructure ? (
              <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
                {templateStructure.map((group, groupIndex) => (
                  <Paper key={group.id || groupIndex} sx={{ 
                    mb: { xs: 3, sm: 4 }, 
                    p: { xs: 2, sm: 3 }, 
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)' 
                  }}>
                    <Typography 
                      variant="h5" 
                      color="primary" 
                      sx={{ 
                        fontWeight: 600, 
                        mb: { xs: 2, sm: 3 }, 
                        pb: { xs: 1, sm: 2 }, 
                        borderBottom: '3px solid #1976d2',
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: { xs: '1.25rem', sm: '1.5rem' }
                      }}
                    >
                      <GroupIcon sx={{ mr: 1, fontSize: { xs: '1.25rem', sm: '1.5rem' } }} />
                      {group.customize_group_label || group.label}
                    </Typography>
                    <Box sx={{ 
                      display: 'grid', 
                      gridTemplateColumns: { 
                        xs: '1fr', 
                        sm: 'repeat(2, 1fr)',
                        md: 'repeat(2, 1fr)'
                      }, 
                      gap: { xs: 2, sm: 3 } 
                    }}>
                      {group.fields.map((field, fieldIndex) => {
                        const fieldLabel = field.customize_field_label || field.label;
                        const fieldValue = roleLevelDetails.fields?.[fieldLabel];
                        
                        return (
                          <Box key={field.id || fieldIndex} sx={{ mb: { xs: 1, sm: 2 } }}>
                            <Typography 
                              variant="subtitle1" 
                              sx={{ 
                                fontWeight: 600, 
                                color: 'text.secondary',
                                mb: { xs: 0.5, sm: 1 },
                                display: 'flex',
                                alignItems: 'center',
                                fontSize: { xs: '0.875rem', sm: '1rem' }
                              }}
                            >
                              <FieldIcon sx={{ mr: 1, fontSize: { xs: '0.875rem', sm: '1rem' } }} />
                              {fieldLabel}
                              {field.is_required && (
                                <span style={{ color: '#d32f2f', marginLeft: '4px' }}>*</span>
                              )}
                            </Typography>
                            <Typography 
                              variant="body1" 
                              sx={{ 
                                color: 'text.primary',
                                backgroundColor: '#f8f9fa',
                                padding: { xs: '8px 12px', sm: '12px 16px' },
                                borderRadius: '8px',
                                minHeight: { xs: '20px', sm: '24px' },
                                border: '1px solid #e0e0e0',
                                fontSize: { xs: '0.875rem', sm: '1rem' },
                                lineHeight: 1.5,
                                wordBreak: 'break-word'
                              }}
                            >
                              {fieldValue !== null && fieldValue !== undefined && fieldValue !== ''
                                ? (typeof fieldValue === 'object' && fieldValue.display 
                                    ? fieldValue.display 
                                    : fieldValue)
                                : 'N/A'
                              }
                            </Typography>
                          </Box>
                        );
                      })}
                    </Box>
                  </Paper>
                ))}
              </Box>
            ) : roleLevelDetails ? (
              // Fallback to old format if template structure is not available
              <Box sx={{ maxWidth: { xs: '100%', sm: 800 }, mx: 'auto' }}>
                <Paper sx={{ p: { xs: 2, sm: 3 }, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                  <Typography variant="h5" color="primary" sx={{ 
                    mb: { xs: 2, sm: 3 }, 
                    fontWeight: 600,
                    fontSize: { xs: '1.25rem', sm: '1.5rem' }
                  }}>
                    Role Level Information
                  </Typography>
                  <Box sx={{ 
                    display: 'grid', 
                    gridTemplateColumns: { 
                      xs: '1fr', 
                      sm: 'repeat(2, 1fr)',
                      md: 'repeat(2, 1fr)'
                    }, 
                    gap: { xs: 2, sm: 3 } 
                  }}>
                    {Object.entries(roleLevelDetails.fields || {}).map(([key, val]) => (
                      <Box key={key} sx={{ mb: { xs: 1, sm: 2 } }}>
                        <Typography variant="subtitle1" sx={{ 
                          fontWeight: 600, 
                          color: 'text.secondary', 
                          mb: { xs: 0.5, sm: 1 },
                          fontSize: { xs: '0.875rem', sm: '1rem' }
                        }}>
                          {key}
                        </Typography>
                        <Typography 
                          variant="body1" 
                          sx={{ 
                            color: 'text.primary',
                            backgroundColor: '#f8f9fa',
                            padding: { xs: '8px 12px', sm: '12px 16px' },
                            borderRadius: '8px',
                            border: '1px solid #e0e0e0',
                            fontSize: { xs: '0.875rem', sm: '1rem' },
                            lineHeight: 1.5,
                            wordBreak: 'break-word'
                          }}
                        >
                          {typeof val === "object" && val.display
                            ? val.display
                            : val || "N/A"}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </Paper>
              </Box>
            ) : (
              <Box display="flex" justifyContent="center" alignItems="center" py={{ xs: 4, sm: 8 }}>
                <Typography variant="h6" color="error" sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                  Error loading details.
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </Dialog>
    </Box>
  );
};

export default RoleLevels;
