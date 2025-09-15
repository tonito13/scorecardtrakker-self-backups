# Audit System Design & Implementation Plan

## Database Schema Overview

### 1. `audit_logs` Table
**Purpose**: Main audit log table storing all system activities

**Key Fields**:
- `id` (UUID): Primary key
- `company_id` (VARCHAR): Company identifier for multi-tenant isolation
- `user_id` (INTEGER): ID of user who performed the action
- `username` (VARCHAR): Username for quick reference
- `action` (VARCHAR): Type of action (CREATE, UPDATE, DELETE, LOGIN, LOGOUT, EVALUATE, etc.)
- `entity_type` (VARCHAR): Type of entity affected (scorecard, employee, job_role, evaluation, user, etc.)
- `entity_id` (VARCHAR): Unique identifier of the affected entity
- `entity_name` (VARCHAR): Human-readable name of the affected entity
- `description` (TEXT): Human-readable description of what happened
- `ip_address` (VARCHAR): Client IP address
- `user_agent` (TEXT): Browser/client information
- `request_data` (JSONB): Request parameters and data
- `response_data` (JSONB): Response data if relevant
- `status` (VARCHAR): success, error, warning
- `error_message` (TEXT): Error details if status is error
- `created` (TIMESTAMP): When the action occurred

### 2. `audit_log_details` Table
**Purpose**: Detailed field-level changes for complex operations

**Key Fields**:
- `id` (UUID): Primary key
- `audit_log_id` (UUID): Foreign key to audit_logs
- `field_name` (VARCHAR): Name of the field that changed
- `field_label` (VARCHAR): Human-readable label for the field
- `old_value` (TEXT): Previous value
- `new_value` (TEXT): New value
- `change_type` (VARCHAR): added, changed, removed
- `created` (TIMESTAMP): When the change occurred

## API Endpoints Design

### 1. Audit Logging Endpoints
```
POST /api/audit-logs/create.json
- Create new audit log entry
- Body: { action, entity_type, entity_id, entity_name, description, request_data, response_data, status, error_message }

POST /api/audit-logs/create-with-details.json
- Create audit log with field-level details
- Body: { ...audit_log_data, details: [{ field_name, field_label, old_value, new_value, change_type }] }
```

### 2. Audit Retrieval Endpoints
```
GET /api/audit-logs/getAuditLogs.json
- Get paginated audit logs with filtering
- Query params: page, limit, search, action, entity_type, date_from, date_to, user_id

GET /api/audit-logs/getAuditLogDetails.json
- Get detailed changes for a specific audit log
- Query params: audit_log_id

GET /api/audit-logs/getAuditStats.json
- Get audit statistics and summaries
- Query params: date_from, date_to, group_by (action, entity_type, user)
```

## Implementation Strategy

### Phase 1: Core Infrastructure
1. **Create Database Tables** (✅ Done)
   - Run migration files in both central and company databases
   - Verify table structure and indexes

2. **Create Backend Models**
   - `AuditLog.php` entity
   - `AuditLogDetail.php` entity
   - `AuditLogsTable.php` table class
   - `AuditLogDetailsTable.php` table class

3. **Create Audit Service**
   - `AuditService.php` - Centralized audit logging service
   - Methods: `logAction()`, `logWithDetails()`, `getAuditLogs()`, `getAuditStats()`

### Phase 2: API Implementation
1. **Create Audit Controller**
   - `AuditLogsController.php` with CRUD operations
   - Implement all API endpoints
   - Add authentication and authorization

2. **Create Audit Middleware**
   - `AuditMiddleware.php` - Automatically log API requests
   - Intercept requests and responses
   - Log authentication events

### Phase 3: Integration
1. **Integrate with Existing Controllers**
   - Add audit logging to all existing controllers
   - Log: CREATE, UPDATE, DELETE operations
   - Log: Authentication events (login/logout)
   - Log: Evaluation events

2. **Create Audit Helper Functions**
   - `auditLog()` - Global helper function
   - `auditLogWithDetails()` - Helper for detailed logging
   - `getClientInfo()` - Extract IP and user agent

### Phase 4: Frontend Implementation
1. **Create Audit Components**
   - `AuditLogsList.jsx` - Paginated list of audit logs
   - `AuditLogDetails.jsx` - Detailed view of changes
   - `AuditStats.jsx` - Statistics and charts
   - `AuditFilters.jsx` - Filtering and search

2. **Update AuditAndHistory Page**
   - Replace placeholder content
   - Add filtering, search, and pagination
   - Add export functionality

## Action Types to Track

### Authentication Actions
- `LOGIN` - User login
- `LOGOUT` - User logout
- `LOGIN_FAILED` - Failed login attempts
- `PASSWORD_CHANGE` - Password changes
- `ACCOUNT_LOCKED` - Account lockouts

### Scorecard Actions
- `SCORECARD_CREATE` - Create new scorecard
- `SCORECARD_UPDATE` - Update existing scorecard
- `SCORECARD_DELETE` - Delete scorecard
- `SCORECARD_EVALUATE` - Evaluate scorecard
- `SCORECARD_ASSIGN` - Assign scorecard to employee
- `SCORECARD_UNASSIGN` - Unassign scorecard

### Employee Actions
- `EMPLOYEE_CREATE` - Create new employee
- `EMPLOYEE_UPDATE` - Update employee information
- `EMPLOYEE_DELETE` - Delete employee
- `EMPLOYEE_FILE_UPLOAD` - Upload employee file
- `EMPLOYEE_FILE_DELETE` - Delete employee file

### Job Role Actions
- `JOB_ROLE_CREATE` - Create new job role
- `JOB_ROLE_UPDATE` - Update job role
- `JOB_ROLE_DELETE` - Delete job role

### Template Actions
- `TEMPLATE_UPDATE` - Update template configuration
- `TEMPLATE_FIELD_ADD` - Add new template field
- `TEMPLATE_FIELD_REMOVE` - Remove template field
- `TEMPLATE_FIELD_UPDATE` - Update template field

### System Actions
- `SYSTEM_BACKUP` - System backup
- `SYSTEM_RESTORE` - System restore
- `DATA_EXPORT` - Data export
- `DATA_IMPORT` - Data import

## Field-Level Change Tracking

### Scorecard Fields
- `scorecard_code` - Scorecard Code
- `strategies_tactics` - Strategies/Tactics
- `measures` - Measures
- `deadline` - Deadline
- `points` - Points
- `weight` - Weight (%)
- `assigned_employee_username` - Assigned Employee
- `parent_scorecard_id` - Parent Scorecard

### Employee Fields
- `first_name` - First Name
- `last_name` - Last Name
- `email` - Email Address
- `phone` - Phone Number
- `department` - Department
- `position` - Position
- `hire_date` - Hire Date
- `status` - Status

### Job Role Fields
- `job_role_name` - Job Role Name
- `description` - Description
- `level` - Level
- `department` - Department
- `status` - Status

## Security Considerations

1. **Data Privacy**
   - Don't log sensitive data (passwords, SSNs, etc.)
   - Mask sensitive fields in audit logs
   - Implement data retention policies

2. **Access Control**
   - Only authorized users can view audit logs
   - Role-based access to different audit sections
   - Audit log access should itself be audited

3. **Performance**
   - Use indexes for efficient querying
   - Implement pagination for large datasets
   - Consider archiving old audit logs

4. **Compliance**
   - Ensure audit logs meet compliance requirements
   - Implement tamper-proof logging
   - Regular audit log integrity checks

## Next Steps

1. **Run Database Queries** - Execute the SQL queries in pgAdmin
2. **Create Backend Models** - Implement CakePHP models
3. **Create Audit Service** - Implement centralized logging service
4. **Create API Controller** - Implement audit API endpoints
5. **Integrate with Existing Code** - Add audit logging to all controllers
6. **Create Frontend Components** - Build audit log viewing interface
7. **Test and Deploy** - Comprehensive testing and deployment
