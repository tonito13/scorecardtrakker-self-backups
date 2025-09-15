import React, { useEffect, useState } from "react";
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
import AssignmentIcon from "@mui/icons-material/Assignment";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { useNavigate } from "react-router-dom";
import { AxiosInstance } from "../utils/AxiosInstance";
import DeleteConfirmationDialog from "./DeleteConfirmationDialog";
import ProgressModal from "./ProgressModal";
import SuccessErrorModal from "./SuccessErrorModal";

const JobRoles = () => {
  const navigate = useNavigate();
  const axios = AxiosInstance();
  const [jobRoles, setJobRoles] = useState([]);
  // Default fallback headers
  const defaultHeaders = [
    { id: "roleCode", label: "Role Code" },
    { id: "officialDesignation", label: "Official Designation" },
    { id: "level", label: "Level" },
    { id: "actions", label: "Actions" }
  ];

  // Initialize with default headers to ensure table always displays
  const [tableHeaders, setTableHeaders] = useState(defaultHeaders);
  const [headersLoading, setHeadersLoading] = useState(true);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [error, setError] = useState(null);
  const [headersError, setHeadersError] = useState(null); // Separate error for headers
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
  const [selectedJobRole, setSelectedJobRole] = useState(null);

  // Fetch table headers
  useEffect(() => {
    const fetchHeaders = async () => {
      setHeadersLoading(true);
      try {
        const headersResponse = await axios.get(
          "/job-roles/table-headers.json"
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

  // Fetch job roles with pagination, search, and sorting
  useEffect(() => {
    const fetchRoles = async () => {
      setRolesLoading(true);
      try {
        const params = {
          page: page + 1, // Backend expects 1-based pagination
          limit: rowsPerPage,
          search: searchTerm,
          sortField: sortField,
          sortOrder: sortOrder,
        };

        const rolesResponse = await axios.get(
          "/job-roles/get-job-roles-data.json",
          { params }
        );
        
        if (!rolesResponse.data.success) {
          throw new Error(
            rolesResponse.data.message || "Failed to fetch job roles"
          );
        }
        
        setJobRoles(rolesResponse.data.data.records || rolesResponse.data.data);
        setTotalRows(rolesResponse.data.data.total || rolesResponse.data.data.length || 0);
        setError(null); // Clear any previous data errors
      } catch (error) {
        console.error("Error fetching job roles:", error);
        setError(
          error.message || "Failed to load job roles. Please try again."
        );
        setJobRoles([]); // Set empty array on error
        setTotalRows(0);
      } finally {
        setRolesLoading(false);
      }
    };

    fetchRoles();
  }, [page, rowsPerPage, searchTerm, sortField, sortOrder]);

  // Combine loading states
  const isLoading = headersLoading || rolesLoading;

  // Action handlers using job_role_unique_id
  const handleView = (jobRoleUniqueId) => {
    navigate(`/job-roles/view/${jobRoleUniqueId}`);
  };

  const handleEdit = (jobRoleUniqueId) => {
    navigate(`/job-roles/edit/${jobRoleUniqueId}`);
  };

  const handleDelete = (jobRoleUniqueId) => {
    const jobRole = jobRoles.find(
      (role) => role.job_role_unique_id === jobRoleUniqueId
    );
    setSelectedJobRole(jobRole);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    setDeleteDialogOpen(false);
    setProgressModalOpen(true);

    try {
      const response = await axios.post("/job-roles/deleteJobRole", {
        job_role_unique_id: selectedJobRole.job_role_unique_id,
      });
      if (!response.data.success) {
        throw new Error(response.data.message || "Failed to delete job role");
      }

      // Refresh the data after deletion to maintain pagination state
      // The useEffect will automatically refetch with current pagination/search/sort params

      setSuccessErrorModal({
        open: true,
        type: "success",
        message: `Job role ${
          selectedJobRole.role_code || "N/A"
        } deleted successfully!`,
      });
    } catch (error) {
      console.error("Error deleting job role:", error);
      setSuccessErrorModal({
        open: true,
        type: "error",
        message:
          error.message || "Failed to delete job role. Please try again.",
      });
    } finally {
      setProgressModalOpen(false);
      setSelectedJobRole(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setSelectedJobRole(null);
  };

  const handleSuccessErrorClose = () => {
    setSuccessErrorModal({ open: false, type: "", message: "" });
  };

  const handleAdd = () => {
    navigate("/job-roles/add");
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

  // Helper function to map header id to job role data key
  const getDataForHeader = (headerId, role) => {
    if (headerId === "actions") return null; // Actions column is handled separately
    const keyMap = {
      roleCode: "role_code",
      officialDesignation: "official_designation",
      level: "level",
    };
    const dataKey = keyMap[headerId] || headerId;
    return role[dataKey] || "N/A";
  };

  // Mapping between header IDs and backend data keys
  const headerIdToDataKey = {
    roleCode: "role_code",
    officialDesignation: "official_designation",
    level: "level",
  };

  // Helper function to map backend data key to header ID for UI
  const getHeaderIdFromDataKey = (dataKey) => {
    const dataKeyToHeaderId = {
      role_code: "roleCode",
      official_designation: "officialDesignation",
      level: "level",
    };
    return dataKeyToHeaderId[dataKey] || dataKey;
  };

  // Sorting logic
  const handleSort = (field) => {
    if (field === "actions") return; // Don't sort actions column
    
    const dataKey = headerIdToDataKey[field] || field;
    const isAsc = sortField === dataKey && sortOrder === "asc";
    setSortField(dataKey);
    setSortOrder(isAsc ? "desc" : "asc");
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
            <AssignmentIcon sx={{ mr: 0.5 }} fontSize="small" />
            Job Roles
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
            <AssignmentIcon fontSize="large" />
          </Avatar>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="primary.main">
              Job Roles
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Manage organizational job roles and positions
            </Typography>
          </Box>
        </Box>

        <Box sx={{ mt: 4 }}>
          {/* Job Roles Table Section */}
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
                <AssignmentIcon color="primary" />
                <Typography variant="h6" fontWeight="bold">
                  Job Roles List
                </Typography>
                <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    {totalRows} total roles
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
                  ADD JOB ROLE
                </Button>
                
                <TextField
                  placeholder="Search job roles..."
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
                                  active={sortField === (headerIdToDataKey[header.id] || header.id)}
                                  direction={sortField === (headerIdToDataKey[header.id] || header.id) ? sortOrder : "asc"}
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
                      {rolesLoading ? (
                        <TableRow>
                          <TableCell colSpan={tableHeaders.length} align="center">
                            <CircularProgress size={20} /> Loading job roles...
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
                      ) : jobRoles.length > 0 ? (
                        jobRoles.map((role) => (
                          <TableRow
                            key={role.job_role_unique_id}
                            sx={{ 
                              "&:last-child td, &:last-child th": { border: 0 },
                              '&:hover': { bgcolor: 'grey.50' }
                            }}
                          >
                            {tableHeaders.map((header) =>
                              header.id === "actions" ? (
                                <TableCell key={header.id}>
                                  <Box sx={{ display: 'flex', gap: 1 }}>
                                    <Tooltip title="View Job Role" arrow>
                                      <IconButton
                                        size="small"
                                        color="primary"
                                        onClick={() => handleView(role.job_role_unique_id)}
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
                                    <Tooltip title="Edit Job Role" arrow>
                                      <IconButton
                                        size="small"
                                        color="secondary"
                                        onClick={() => handleEdit(role.job_role_unique_id)}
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
                                    <Tooltip title="Delete Job Role" arrow>
                                      <IconButton
                                        size="small"
                                        color="error"
                                        onClick={() => handleDelete(role.job_role_unique_id)}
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
                                  {getDataForHeader(header.id, role)}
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
                              <AssignmentIcon sx={{ fontSize: 60, mb: 2, opacity: 0.5 }} />
                              <Typography variant="h6" gutterBottom>
                                No Job Roles Found
                              </Typography>
                              <Typography variant="body2">
                                Create your first job role to get started.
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
        data={selectedJobRole?.official_designation || "this job role"}
      />
      <ProgressModal
        open={progressModalOpen}
        message="Deleting job role... Please wait..."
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

export default JobRoles;