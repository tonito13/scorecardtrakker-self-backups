import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  TextField,
  InputAdornment,
  Breadcrumbs,
  Link,
  Avatar,
  Paper,
  CircularProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Chip,
  TablePagination,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import HomeIcon from "@mui/icons-material/Home";
import HistoryIcon from "@mui/icons-material/History";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import StarIcon from "@mui/icons-material/Star";
import DeleteIcon from "@mui/icons-material/Delete";
import PersonIcon from "@mui/icons-material/Person";
import { useNavigate } from "react-router-dom";
import { AxiosInstance } from "../utils/AxiosInstance";
import debounce from "lodash/debounce";

const AuditAndHistory = () => {
  const navigate = useNavigate();
  const axios = AxiosInstance();
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [total, setTotal] = useState(0);

  const safeRequest = async (fn) => {
    try {
      return await fn();
    } catch (err) {
      throw err;
    }
  };

  // Fetch audit logs
  const debouncedFetchAuditLogs = useCallback(
    debounce((searchValue, currentPage = page, currentRowsPerPage = rowsPerPage) => {
      const fetchAuditLogs = async () => {
        setLoading(true);
        try {
          const params = {
            search: searchValue,
            sortField: 'created',
            sortOrder: 'desc',
            page: currentPage + 1, // Backend uses 1-based pagination
            limit: currentRowsPerPage,
          };

          // Remove empty parameters
          Object.keys(params).forEach(key => {
            if (params[key] === '' || params[key] === null || params[key] === undefined) {
              delete params[key];
            }
          });

          const response = await safeRequest(() =>
            axios.get("/audit-logs/getAuditLogs.json", { params })
          );
          
          if (!response.data.success) {
            throw new Error(
              response.data.message || "Failed to fetch audit logs"
            );
          }
          
          setAuditLogs(response.data.data || []);
          setTotal(response.data.pagination?.total || 0);
          setError(null);
          
          // Debug each audit log entry
          console.log('🔍 DEBUG: fetchAuditLogs - Response data:', response.data.data);
          response.data.data.forEach((log, index) => {
            console.log(`🔍 DEBUG: fetchAuditLogs - Log ${index}:`, {
              id: log.id,
              action: log.action,
              entity_name: log.entity_name,
              username: log.username,
              employee_name: log.employee_name,
              user_data: log.user_data,
              description: log.description
            });
          });
        } catch (error) {
          console.error("Error fetching audit logs:", error);
          setError(
            error.message || "Failed to load audit logs. Please try again."
          );
          setAuditLogs([]);
        } finally {
          setLoading(false);
        }
      };
      fetchAuditLogs();
    }, 500),
    [page, rowsPerPage]
  );

  // Pagination handlers
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
    debouncedFetchAuditLogs(searchTerm, newPage, rowsPerPage);
  };

  const handleChangeRowsPerPage = (event) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setPage(0); // Reset to first page when changing rows per page
    debouncedFetchAuditLogs(searchTerm, 0, newRowsPerPage);
  };

  useEffect(() => {
    debouncedFetchAuditLogs(searchTerm);
  }, [searchTerm, debouncedFetchAuditLogs]);

  // Search handler
  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
  };

  // Get action icon and color
  const getActionIcon = (action) => {
    switch (action?.toUpperCase()) {
      case 'CREATE':
        return <AddIcon sx={{ color: 'green' }} />;
      case 'UPDATE':
        return <EditIcon sx={{ color: 'orange' }} />;
      case 'DELETE':
        return <DeleteIcon sx={{ color: 'red' }} />;
      case 'EVALUATE':
        return <StarIcon sx={{ color: 'blue' }} />;
      case 'LOGIN':
      case 'LOGOUT':
        return <PersonIcon sx={{ color: 'purple' }} />;
      default:
        return <HistoryIcon sx={{ color: 'grey' }} />;
    }
  };

  // Get action title
  const getActionTitle = (log) => {
    const action = log.action?.toUpperCase();
    const entityType = log.entity_type;
    const entityName = log.entity_name;

    switch (action) {
      case 'CREATE':
        return `${entityType === 'scorecard' ? 'Scorecard' : entityType} Created`;
      case 'UPDATE':
        return `${entityType === 'scorecard' ? 'Scorecard' : entityType} Edited`;
      case 'DELETE':
        return `${entityType === 'scorecard' ? 'Scorecard' : entityType} Deleted`;
      case 'EVALUATE':
        return 'Scorecard Evaluated';
      case 'LOGIN':
        return 'User Logged In';
      case 'LOGOUT':
        return 'User Logged Out';
      default:
        return `${action} ${entityType}`;
    }
  };

  // Get action description
  const getActionDescription = (log) => {
    const action = log.action?.toUpperCase();
    const entityName = log.entity_name;
    const description = log.description;

    if (description) {
      return description;
    }

    switch (action) {
      case 'CREATE':
        return `Created new ${log.entity_type} '${entityName || 'Unknown'}'`;
      case 'UPDATE':
        return `Updated ${log.entity_type} '${entityName || 'Unknown'}'`;
      case 'DELETE':
        return `Removed ${log.entity_type} '${entityName || 'Unknown'}'`;
      case 'EVALUATE':
        return `Evaluated scorecard '${entityName || 'Unknown'}'`;
      case 'LOGIN':
        return `User ${log.username} logged in`;
      case 'LOGOUT':
        return `User ${log.username} logged out`;
      default:
        return `${action} performed on ${log.entity_type}`;
    }
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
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
            <HistoryIcon sx={{ mr: 0.5 }} fontSize="small" />
            Audit and Logs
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
            <HistoryIcon fontSize="large" />
          </Avatar>
          <Box>
            <Typography variant="h4" fontWeight="bold" color="primary.main">
              Audit and Logs
            </Typography>
            <Typography variant="body1" color="text.secondary">
              View all activity and changes made across the application
            </Typography>
          </Box>
        </Box>

        {/* Activity Log Section */}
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
              <HistoryIcon color="primary" />
              <Typography variant="h6" fontWeight="bold">
                Activity Log
              </Typography>
              <Box sx={{ ml: 'auto' }}>
                <TextField
                  placeholder="Search logs..."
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
            </Box>

            {/* Activity Log List */}
            <Box sx={{ maxHeight: '70vh', overflowY: 'auto' }}>
              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress size={20} />
                  <Typography sx={{ ml: 2 }}>Loading activity log...</Typography>
                </Box>
              ) : error ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography color="error">
                    {error}
                  </Typography>
                </Box>
              ) : auditLogs.length > 0 ? (
                <List sx={{ p: 0 }}>
                  {auditLogs.map((log, index) => (
                    <React.Fragment key={log.id}>
                      <ListItem sx={{ 
                        alignItems: 'flex-start',
                        py: 2,
                        px: 0,
                        '&:hover': { bgcolor: 'grey.50' }
                      }}>
                        <ListItemIcon sx={{ minWidth: 40, mt: 1 }}>
                          {getActionIcon(log.action)}
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <Typography variant="subtitle1" fontWeight="bold" color="text.primary">
                                {getActionTitle(log)}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" sx={{ ml: 2, whiteSpace: 'nowrap' }}>
                                {formatDate(log.created)}
                              </Typography>
                            </Box>
                          }
                          secondary={
                            <Box sx={{ mt: 1 }}>
                              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                {getActionDescription(log)}
                              </Typography>
                              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                                <Typography variant="caption" color="text.secondary">
                                  User: {log.employee_name || log.username}
                                </Typography>
                                {log.entity_name && (
                                  <Typography variant="caption" color="text.secondary">
                                    {log.entity_type === 'scorecard' ? 'Scorecard' : log.entity_type}: {log.entity_name}
                                  </Typography>
                                )}
                                {log.entity_id && (
                                  <Typography variant="caption" color="text.secondary">
                                    ID: {log.entity_id}
                                  </Typography>
                                )}
                              </Box>
                              
                              {/* Field Changes Display */}
                              {log.audit_log_details && log.audit_log_details.length > 0 && (
                                <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'grey.200' }}>
                                  <Typography variant="subtitle2" fontWeight="bold" color="text.primary" sx={{ mb: 1 }}>
                                    Changes Made:
                                  </Typography>
                                  {log.audit_log_details.map((detail, detailIndex) => (
                                    <Box key={detailIndex} sx={{ mb: 1, p: 1, bgcolor: 'white', borderRadius: 0.5, border: '1px solid', borderColor: 'grey.100' }}>
                                      <Typography variant="body2" fontWeight="medium" color="text.primary">
                                        {detail.field_label || detail.field_name}:
                                      </Typography>
                                      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 0.5 }}>
                                        {detail.old_value && (
                                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                            <Typography variant="caption" color="error.main" fontWeight="medium">
                                              From:
                                            </Typography>
                                            <Chip 
                                              label={detail.old_value} 
                                              size="small" 
                                              variant="outlined" 
                                              sx={{ 
                                                bgcolor: 'error.50', 
                                                borderColor: 'error.200',
                                                color: 'error.700',
                                                fontSize: '0.75rem'
                                              }} 
                                            />
                                          </Box>
                                        )}
                                        {detail.old_value && detail.new_value && (
                                          <Typography variant="caption" color="text.secondary">
                                            →
                                          </Typography>
                                        )}
                                        {detail.new_value && (
                                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                            <Typography variant="caption" color="success.main" fontWeight="medium">
                                              To:
                                            </Typography>
                                            <Chip 
                                              label={detail.new_value} 
                                              size="small" 
                                              variant="outlined" 
                                              sx={{ 
                                                bgcolor: 'success.50', 
                                                borderColor: 'success.200',
                                                color: 'success.700',
                                                fontSize: '0.75rem'
                                              }} 
                                            />
                                          </Box>
                                        )}
                                        {detail.change_type === 'added' && (
                                          <Chip 
                                            label="Added" 
                                            size="small" 
                                            color="success" 
                                            variant="outlined"
                                            sx={{ fontSize: '0.75rem' }}
                                          />
                                        )}
                                        {detail.change_type === 'removed' && (
                                          <Chip 
                                            label="Removed" 
                                            size="small" 
                                            color="error" 
                                            variant="outlined"
                                            sx={{ fontSize: '0.75rem' }}
                                          />
                                        )}
                                      </Box>
                                    </Box>
                                  ))}
                                </Box>
                              )}
                            </Box>
                          }
                        />
                      </ListItem>
                      {index < auditLogs.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              ) : (
                <Box sx={{ 
                  textAlign: 'center', 
                  py: 4,
                  color: 'text.secondary'
                }}>
                  <HistoryIcon sx={{ fontSize: 60, mb: 2, opacity: 0.5 }} />
                  <Typography variant="h6" gutterBottom>
                    No Activity Found
                  </Typography>
                  <Typography variant="body2">
                    No activity logs match your search criteria.
                  </Typography>
                </Box>
              )}
            </Box>
            
            {/* Pagination */}
            {auditLogs.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <TablePagination
                  component="div"
                  count={total}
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
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default AuditAndHistory;
