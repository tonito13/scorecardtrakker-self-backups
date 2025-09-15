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
  TableSortLabel,
  TablePagination,
  Paper,
  TextField,
  InputAdornment,
  Button,
  CircularProgress,
  Breadcrumbs,
  Link,
  Avatar,
  Tooltip,
  IconButton,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import HomeIcon from "@mui/icons-material/Home";
import PeopleIcon from "@mui/icons-material/People";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { useNavigate } from "react-router-dom";
import { AxiosInstance } from "../utils/AxiosInstance";
import DeleteConfirmationDialog from "./DeleteConfirmationDialog";
import ProgressModal from "./ProgressModal";
import SuccessErrorModal from "./SuccessErrorModal";
// useAuth no longer needed - logout handled centrally
import debounce from "lodash/debounce";

const Employees = () => {
  const axios = AxiosInstance();
  const navigate = useNavigate(); // Hook for navigation
  // logout is now handled centrally in AxiosInstance
  
  const [employees, setEmployees] = useState([]);
  const [tableHeaders, setTableHeaders] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [sortField, setSortField] = useState("");
  const [sortOrder, setSortOrder] = useState("asc");
  const [headersLoading, setHeadersLoading] = useState(true);
  const [employeesLoading, setEmployeesLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [successErrorModal, setSuccessErrorModal] = useState({
    open: false,
    type: "",
    message: "",
  });
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeNameMap, setEmployeeNameMap] = useState({});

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
          axios.get("/employees/table-headers.json")
        );
        if (!headersResponse.data.success) {
          throw new Error(
            headersResponse.data.message || "Failed to fetch table headers"
          );
        }
        setTableHeaders(headersResponse.data.data);
      } catch (error) {
        console.error("Error fetching headers:", error);
        setError(
          error.message || "Failed to load table headers. Please try again."
        );
      } finally {
        setHeadersLoading(false);
      }
    };

    fetchHeaders();
  }, []);

  const debouncedFetchEmployees = useCallback(
    debounce((searchValue, page, rowsPerPage, sortField, sortOrder) => {
      const fetchEmployees = async () => {
        setEmployeesLoading(true);
        try {
          const params = {
            page: page + 1, // Backend expects 1-based pagination
            limit: rowsPerPage,
            search: searchValue,
            sortField: sortField,
            sortOrder: sortOrder,
          };

          const employeesResponse = await safeRequest(() =>
            axios.get("/employees/getEmployeesData.json", { params })
          );
          
          if (!employeesResponse.data.success) {
            throw new Error(
              employeesResponse.data.message || "Failed to fetch employees"
            );
          }
          
          setEmployees(employeesResponse.data.data.records || employeesResponse.data.data);
          setTotalCount(employeesResponse.data.data.total || employeesResponse.data.data.length || 0);
          setError(null); // Clear any previous data errors
        } catch (error) {
          console.error("Error fetching employees:", error);
          setError(
            error.message || "Failed to load employees. Please try again."
          );
          setEmployees([]); // Set empty array on error
          setTotalCount(0);
        } finally {
          setEmployeesLoading(false);
        }
      };
      fetchEmployees();
    }, 500),
    []
  );

  useEffect(() => {
    debouncedFetchEmployees(search, page, rowsPerPage, sortField, sortOrder);
  }, [search, page, rowsPerPage, sortField, sortOrder, debouncedFetchEmployees]);

  useEffect(() => {
  const fetchAllNames = async () => {
    try {
      const response = await axios.get("/employees/getAllMinimalEmployees.json");
      if (response.data.success) {
        const map = {};
        response.data.data.forEach(emp => {
          map[emp.employee_unique_id] = `${emp.first_name} ${emp.last_name}`;
        });
        setEmployeeNameMap(map);
      }
    } catch (error) {
      console.error("Failed to fetch all employee names", error);
    }
  };

  fetchAllNames();
}, []);

  // Mapping between header IDs and backend data keys
  const headerIdToDataKey = {
    employeeId: "employee_id",
    firstName: "first_name",
    lastName: "last_name",
    jobRole: "job_role",
    reportsTo: "reports_to",
  };

  // Helper function to map backend data key to header ID for UI
  const getHeaderIdFromDataKey = (dataKey) => {
    const dataKeyToHeaderId = {
      employee_id: "employeeId",
      first_name: "firstName",
      last_name: "lastName",
      job_role: "jobRole",
      reports_to: "reportsTo",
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

  // Pagination handlers
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  // Action handlers
  const handleView = (employeeUniqueId) => {
    window.open(`/employees/view/${employeeUniqueId}`, "_blank");
  };

  const handleEdit = (employeeUniqueId) => {
    window.open(`/employees/edit/${employeeUniqueId}`, "_blank");
  };

  const handleDelete = (employeeUniqueId) => {
    const employee = employees.find(
      (emp) => emp.employee_unique_id === employeeUniqueId
    );
    setSelectedEmployee(employee);
    setDeleteDialogOpen(true);
  };


  const handleDeleteConfirm = async () => {
    setDeleteDialogOpen(false);
    setProgressModalOpen(true);

    try {
      const response = await axios.post("/employees/deleteEmployee.json", {
        employee_unique_id: selectedEmployee.employee_unique_id,
      });
      if (!response.data.success) {
        throw new Error(response.data.message || "Failed to delete employee");
      }

      setEmployees((prev) =>
        prev.filter(
          (emp) => emp.employee_unique_id !== selectedEmployee.employee_unique_id
        )
      );

      setSuccessErrorModal({
        open: true,
        type: "success",
        message: `Employee ${
          selectedEmployee.first_name || "N/A"
        } deleted successfully!`,
      });
      setTotalCount((prev) => prev - 1);
    } catch (error) {
      console.error("Error deleting employee:", error);
      setSuccessErrorModal({
        open: true,
        type: "error",
        message: error.message || "Failed to delete employee. Please try again.",
      });
    } finally {
      setProgressModalOpen(false);
      setSelectedEmployee(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setSelectedEmployee(null);
  };

  const handleSuccessErrorClose = () => {
    setSuccessErrorModal({ open: false, type: "", message: "" });
  };

  const handleAdd = () => {
    navigate("/employees/add-employee");
  };

  // Helper function to map header id to employee data key
  const getDataForHeader = (headerId, employee) => {
    if (headerId === "actions") return null; // Actions column is handled separately
    const keyMap = {
      employeeId: "employee_id",
      firstName: "first_name",
      lastName: "last_name",
      jobRole: "job_role",
      reportsTo: "reports_to",
    };
    const dataKey = keyMap[headerId] || headerId;

    if (headerId === "reportsTo") {
      return employeeNameMap[employee.reports_to] || employee.reports_to || "N/A";
    }

    return employee[dataKey] || "N/A";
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
            <PeopleIcon sx={{ mr: 0.5 }} fontSize="small" />
            Employees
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
            <PeopleIcon fontSize="large" />
          </Avatar>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="primary.main">
              Employees
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Manage organizational employees and personnel
            </Typography>
          </Box>
        </Box>

        <Box sx={{ mt: 4 }}>
          {/* Employees Table Section */}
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
                <PeopleIcon color="primary" />
                <Typography variant="h6" fontWeight="bold">
                  Employees List
                </Typography>
                <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    {totalCount} total employees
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
                  ADD EMPLOYEE
                </Button>
                
                <TextField
                  placeholder="Search employees..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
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
                      {employeesLoading ? (
                        <TableRow>
                          <TableCell colSpan={tableHeaders.length} align="center">
                            <CircularProgress size={20} /> Loading employees...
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
                      ) : employees.length > 0 ? (
                        employees.map((employee) => (
                          <TableRow
                            key={employee.employee_unique_id}
                            sx={{ 
                              "&:last-child td, &:last-child th": { border: 0 },
                              '&:hover': { bgcolor: 'grey.50' }
                            }}
                          >
                            {tableHeaders.map((header) =>
                              header.id === "actions" ? (
                                <TableCell key={header.id}>
                                  <Box sx={{ display: 'flex', gap: 1 }}>
                                    <Tooltip title="View Employee" arrow>
                                      <IconButton
                                        size="small"
                                        color="primary"
                                        onClick={() => handleView(employee.employee_unique_id)}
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
                                    <Tooltip title="Edit Employee" arrow>
                                      <IconButton
                                        size="small"
                                        color="secondary"
                                        onClick={() => handleEdit(employee.employee_unique_id)}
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
                                    <Tooltip title="Delete Employee" arrow>
                                      <IconButton
                                        size="small"
                                        color="error"
                                        onClick={() => handleDelete(employee.employee_unique_id)}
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
                                  {getDataForHeader(header.id, employee)}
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
                              <PeopleIcon sx={{ fontSize: 60, mb: 2, opacity: 0.5 }} />
                              <Typography variant="h6" gutterBottom>
                                No Employees Found
                              </Typography>
                              <Typography variant="body2">
                                Create your first employee to get started.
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
                  count={totalCount}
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

      {/* Dialogs */}
      <DeleteConfirmationDialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        data={selectedEmployee?.first_name || "this employee"}
      />
      <ProgressModal
        open={progressModalOpen}
        message="Deleting employee... Please wait..."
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

export default Employees;