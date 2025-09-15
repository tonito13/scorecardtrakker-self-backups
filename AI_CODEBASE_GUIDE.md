# Scorecard Trakker - AI Codebase Guide

## Overview
Scorecard Trakker is a comprehensive organizational management system built with a modern tech stack. The system consists of three main components:
1. **Backend**: CakePHP 5.1 API with PostgreSQL database
2. **Frontend**: React 19 + Material-UI web application
3. **Database**: PostgreSQL with Docker containerization

## System Architecture

### High-Level Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │   Database      │
│   (React + MUI) │◄──►│  (CakePHP API)  │◄──►│  (PostgreSQL)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Technology Stack
- **Backend**: CakePHP 5.1, PHP 8.1+, JWT Authentication, CORS support
- **Frontend**: React 19, Material-UI 7, React Router 7, Axios, Vite
- **Database**: PostgreSQL 15, Docker containerization
- **Authentication**: JWT tokens with RS256 algorithm
- **Development**: Vite, ESLint, Docker Compose, Hot Module Replacement (HMR)

## Backend (CakePHP) Structure

### Core Application Files
- **`src/Application.php`**: Main application bootstrap with authentication and middleware configuration
- **`config/routes.php`**: API routing configuration with CORS middleware
- **`composer.json`**: PHP dependencies including CakePHP, JWT, and authentication plugins

### Authentication System
The backend implements a dual authentication system:
1. **API Authentication**: JWT-based with RS256 algorithm
2. **Web Authentication**: Session-based with form authentication

**Key Authentication Features:**
- JWT tokens stored in `config/jwt.key` (private key)
- Token expiration: 8 hours (28800 seconds)
- CORS headers configured for cross-origin requests
- CSRF protection disabled for API routes

**⚠️ IMPORTANT: Authentication Flow Issue**
The current `UsersController::login()` method is incomplete and missing:
- `$this->Authentication->setIdentity($user)` call
- `company_id` in the response
- Proper authentication result population

This affects all template operations that rely on `$authResult->getData()->company_id`.

### API Controllers Structure
Located in `src/Controller/Api/`:

#### Base Controller (`ApiController.php`)
- Extends CakePHP's base Controller
- Implements CORS headers and JWT token generation
- Provides `getTable()` method for dynamic table access
- Handles company-specific database connections

**Key Method: `getTable($tableName, $companyId = 'default')`**
```php
public function getTable($tableName, $companyId = 'default')
{
    try {
        if ($companyId == 'default') {
            $connection = ConnectionManager::get('default');  // Central DB
        } else {
            $connection = ConnectionManager::get('client_' . $companyId);  // Company DB
        }
        
        $registry = TableRegistry::getTableLocator();
        $registry->clear(); // Clear all loaded tables from the locator
        $tableData = $registry->get($tableName, ['connection' => $connection]);
        
        return $tableData;
    } catch (\Exception $e) {
        debug($e);
    }
}
```

#### Core Controllers
1. **`UsersController.php`**
   - User authentication (login) - **⚠️ INCOMPLETE**
   - JWT token generation
   - User management operations

2. **`EmployeesController.php`** (2811 lines)
   - Employee CRUD operations
   - Template-based employee data management
   - Company-specific data isolation

3. **`JobRolesController.php`** (1005 lines)
   - Job role management
   - Template-based job role creation
   - Unique ID generation (jr-YYYYMMDD-XXXXX format)

4. **`JobRoleTemplatesController.php`** (482 lines)
   - Job role template management
   - Template structure configuration
   - **API Endpoints**: `/job-role-templates/addJobRoleForm.json`, `/job-role-templates/updateJobRoleForm.json`, `/job-role-templates/getJobRoleForm.json`

5. **`RoleLevelsController.php`** (908 lines)
   - Organizational hierarchy management
   - Role level templates and settings

6. **`EmployeeTemplatesController.php`** (251 lines)
   - Employee template management
   - Custom field configuration
   - **API Endpoints**: `/employee-templates/addEmployeeForm.json`, `/employee-templates/updateEmployeeForm.json`, `/employee-templates/getEmployeeForm.json`

7. **`TemplatesSettingsController.php`** (206 lines)
   - Global template settings
   - System configuration management
   - **API Endpoints**: `/templates-settings/` (LevelTemplates operations)

8. **`DashboardController.php`** (103 lines)
   - Dashboard data aggregation
   - System statistics

9. **`ScorecardTemplatesController.php`** (NEW - 250+ lines)
   - Scorecard template management
   - **API Endpoints**: `/scorecard-templates/addScorecardForm.json`, `/scorecard-templates/updateScorecardForm.json`, `/scorecard-templates/getScorecardForm.json`
   - **Default Template Structure**: Six required, undeletable fields:
     - "Code" (short answer)
     - "Strategies/Tactics" (short answer)
     - "Measures" (paragraph)
     - "Deadline" (date)
     - "Points" (number)
     - "Weight (%)" (number, 0-100)

10. **`ScorecardsController.php`** (NEW - 930+ lines)
    - Complete scorecard CRUD operations
    - **API Endpoints**: 
      - `GET /scorecards/tableHeaders.json` - Get table headers for scorecard listing
      - `GET /scorecards/getScorecardTemplate.json` - Get template for add form
      - `GET /scorecards/getScorecardsData.json` - Get scorecards with pagination, search, sorting
      - `POST /scorecards/addScorecard.json` - Create new scorecard
      - `POST /scorecards/deleteScorecard.json` - Soft delete scorecard
      - `POST /scorecards/getScorecardData.json` - Get scorecard data for view/edit
      - `POST /scorecards/updateScorecard.json` - Update existing scorecard
    - **Features**: Pagination, search, sorting, validation, unique ID generation
    - **Helper Methods**: `parseAnswers()`, `validateTemplate()`, `checkExistingScorecardCode()`, `saveScorecardAnswers()`

11. **`ScorecardEvaluationsController.php`** (NEW - 200+ lines)
    - Complete scorecard evaluation CRUD operations
    - **API Endpoints**:
      - `POST /scorecard-evaluations/createScorecardEvaluation.json` - Create new evaluation
      - `GET /scorecard-evaluations/getScorecardEvaluations.json` - Get evaluations for scorecard
      - `POST /scorecard-evaluations/deleteScorecardEvaluation.json` - Delete evaluation
    - **Features**: Period type locking, grade validation, notes management
    - **Helper Methods**: `validatePeriodType()`, `checkPeriodLocking()`, `formatEvaluationData()`

### Data Models
Located in `src/Model/`:

#### Entities (`src/Model/Entity/`)
- **`User.php`**: User entity with personal and system information
- **`RoleLevel.php`**: Organizational hierarchy levels
- **`JobRoleTemplate.php`**: Job role template definitions
- **`JobRoleTemplateAnswer.php`**: Job role template responses
- **`LevelTemplate.php`**: Level template definitions
- **`EmployeeAnswerFile.php`**: Employee file attachments
- **`EmployeeTemplate.php`**: Employee template definitions
- **`EmployeeTemplateAnswer.php`**: Employee template responses
- **`ScorecardTemplate.php`** (NEW): Scorecard template definitions
- **`ScorecardTemplateAnswer.php`** (NEW): Scorecard data responses
- **`ScorecardEvaluation.php`** (NEW): Scorecard evaluation data

#### Tables (`src/Model/Table/`)
- **`UsersTable.php`**: User data validation and business rules
- **`RoleLevelsTable.php`**: Role level management
- **`JobRoleTemplatesTable.php`**: Job role template operations
- **`JobRoleTemplateAnswersTable.php`**: Job role answer management
- **`LevelTemplatesTable.php`**: Level template operations
- **`EmployeeTemplatesTable.php`**: Employee template management
- **`EmployeeTemplateAnswersTable.php`**: Employee answer management
- **`EmployeeAnswerFilesTable.php`**: Employee file management
- **`ScorecardTemplatesTable.php`** (NEW): Scorecard template operations
- **`ScorecardTemplateAnswersTable.php`** (NEW): Scorecard answer management
- **`ScorecardEvaluationsTable.php`** (NEW): Scorecard evaluation operations

### Key Backend Features
1. **Multi-Company Support**: Dynamic database connections based on company ID
2. **Template-Based System**: Flexible data structure using JSON templates
3. **JWT Authentication**: Secure API access with token-based authentication
4. **CORS Support**: Cross-origin request handling
5. **Dynamic Table Access**: Runtime table loading for different companies
6. **Comprehensive Validation**: Input validation and business rule enforcement

## Frontend (React) Structure

### Core Application Files
- **`src/App.jsx`**: Main application with routing and authentication
- **`src/main.jsx`**: Application entry point
- **`src/theme.jsx`**: Material-UI theme configuration

### Authentication System
- **`src/hooks/UseAuth.jsx`**: Authentication context and state management
- **`src/components/RequireAuth.jsx`**: Route protection component
- **`src/components/RedirectIfAuthenticated.jsx`**: Authentication redirect logic
- **`src/components/SignIn.jsx`**: Login form component

### Layout and Navigation
- **`src/components/Layout.jsx`**: Main application layout with routing
- **`src/components/MainDrawer.jsx`**: Navigation drawer with role-based menu filtering

**Updated Navigation Structure:**
```javascript
{
ID  text: "Scorecard Management",
  icon: <AssessmentIcon />,
  subItems: [
    { text: "Scorecards", icon: SUB_ITEM_ICON, path: "/scorecards" },
    { text: "My Scorecards", icon: SUB_ITEM_ICON, path: "/my-scorecards" }, // NEW
  ],
},
{
  text: "Custom Fields",
  icon: <BuildIcon />,
  subItems: [
    { text: "Level Template Settings", icon: SUB_ITEM_ICON, path: "/settings/level-template-settings" },
    { text: "Job Roles Template Settings", icon: SUB_ITEM_ICON, path: "/settings/job-roles" },
    { text: "Employee Template Settings", icon: SUB_ITEM_ICON, path: "/settings/employee-template" },
    { text: "Scorecard Template Settings", icon: SUB_ITEM_ICON, path: "/settings/scorecard-template" },
  ],
}
```

### Core Components

#### Dashboard and Overview
- **`src/components/Dashboard.jsx`**: Main dashboard with statistics and quick actions
- **`src/components/Account.jsx`**: User account management

#### Employee Management
- **`src/components/Employees.jsx`**: Employee listing and management
- **`src/components/AddEmployee.jsx`**: Employee creation form
- **`src/components/EditEmployee.jsx`**: Employee editing interface
- **`src/components/ViewEmployee.jsx`**: Employee detail view
- **`src/components/EmployeeSettings.jsx`**: Employee template configuration

#### Job Role Management
- **`src/components/JobRoles.jsx`**: Job role listing
- **`src/components/AddJobRole.jsx`**: Job role creation
- **`src/components/EditJobRole.jsx`**: Job role editing
- **`src/components/JobRoleView.jsx`**: Job role detail view
- **`src/components/JobRolesSettings.jsx`**: Job role template configuration

#### Role Level Management
- **`src/components/RolesLevels.jsx`**: Role level listing
- **`src/components/AddRoleLevel.jsx`**: Role level creation
- **`src/components/EditRoleLevel.jsx`**: Role level editing
- **`src/components/RoleLevelSettings.jsx`**: Role level template configuration

#### Scorecard Management (NEW)
- **`src/components/ScorecardTemplateSettings.jsx`**: Scorecard template configuration
  - **UI Pattern**: Follows the established `EmployeeSettings.jsx` pattern
  - **Default Fields**: Six required, undeletable fields as specified
  - **API Integration**: Uses new scorecard template endpoints
  - **Responsive Design**: Table view for desktop, cards for mobile
  - **Form Validation**: Comprehensive validation with error handling

- **`src/components/Scorecards.jsx`**: Scorecard management listing page
  - **UI Pattern**: Matches `Employees.jsx` and `JobRoles.jsx` patterns
  - **Features**: Pagination, search, sorting, view/edit/delete actions
  - **Data Fetching**: Uses `getScorecardsData.json` endpoint
  - **Responsive Design**: Table view for desktop, cards for mobile
  - **Actions**: View, Edit, Delete buttons with proper routing

- **`src/components/AddScorecard.jsx`**: Scorecard creation form
  - **UI Pattern**: Matches `AddEmployee.jsx` patterns
  - **Dynamic Form**: Generated from saved template structure
  - **Validation**: On-submit validation (no default red fields)
  - **Redirect**: Returns to scorecard management page after creation
  - **Template Integration**: Fetches template structure for form generation

- **`src/components/EditScorecard.jsx`**: Scorecard editing interface
  - **UI Pattern**: Matches `EditEmployee.jsx` patterns
  - **Data Loading**: Fetches existing scorecard data and template
  - **Validation**: On-submit validation (no default red fields)
  - **Update Logic**: Uses `updateScorecard.json` endpoint
  - **Redirect**: Returns to scorecard management page after update

- **`src/components/ViewScorecard.jsx`**: Scorecard detail view
  - **UI Pattern**: Matches `ViewEmployee.jsx` and `JobRoleView.jsx` patterns
  - **Data Display**: Shows all scorecard fields in organized layout
  - **Actions**: Edit and Delete buttons with proper routing
  - **Responsive Design**: Card-based layout for all screen sizes
  - **Enhanced Features**: Parent scorecard display, child scorecards list, evaluations summary
  - **Data Integration**: Proper employee name resolution and scorecard code extraction

- **`src/components/EvaluateScorecard.jsx`**: Scorecard evaluation interface
  - **UI Pattern**: Modern evaluation interface with pseudo calendar layout
  - **Features**: Period selection, grading form, evaluations summary
  - **Calendar UI**: Modern pseudo calendar with hover effects and checkmarks
  - **Period Locking**: Visual indicators for locked period types
  - **Responsive Design**: Clean table format for evaluations summary
  - **Integration**: Seamless integration with scorecard management system

#### Utility Components
- **`src/components/DeleteConfirmationDialog.jsx`**: Confirmation dialogs
- **`src/components/ProgressModal.jsx`**: Progress indicators
- **`src/components/SuccessErrorModal.jsx`**: Success/error notifications

### State Management and Utilities
- **`src/utils/AxiosInstance.jsx`**: HTTP client with authentication interceptors
- **`src/utils/tokenUtils.jsx`**: JWT token validation and management

### Frontend Features
1. **Responsive Design**: Mobile-first approach with Material-UI breakpoints
2. **Role-Based Access Control**: Menu filtering based on user permissions
3. **Dynamic Navigation**: Collapsible drawer with sub-menu support
4. **Form Validation**: Comprehensive input validation and error handling
5. **Real-time Updates**: Dashboard with live data fetching
6. **File Management**: Support for employee file attachments
7. **Template System**: Dynamic form generation based on backend templates
8. **Hot Module Replacement**: Vite-based development with automatic refresh

## Database Structure

### Multi-Tenant Database Architecture
The system uses a sophisticated multi-tenant architecture with **dual database pattern**:

#### **Central Database (`scorecardtrakker`)**
- **Purpose**: Schema definition, foreign key constraints, and system integrity
- **Contains**: Table structures, constraints, and relationships
- **Data**: **0 rows** (empty tables for schema definition)
- **Why**: Defines the "blueprint" that all company databases must follow

#### **Company Database (`200001`, `200002`, etc.)**
- **Purpose**: Actual data storage and company-specific records
- **Contains**: Company-specific data and working records
- **Data**: **1+ rows** (actual company data)
- **Why**: Stores the actual working data for each company

### Database Configuration
- **PostgreSQL 15**: Primary database engine
- **Port**: 5433 (mapped from container port 5432)
- **Databases**: 
  - Central: `scorecardtrakker`
  - Company: `200001`, `200002`, etc.
- **User**: `scorecardtrakker_user`
- **Container**: `scorecardtrakker_postgres_database`

### Database Schema
The system uses a template-based approach where data structure is defined dynamically:

#### Core Tables
1. **`users`**: System users with company association
2. **`employee_templates`**: Employee data structure definitions
3. **`employee_template_answers`**: Employee data responses
4. **`job_role_templates`**: Job role structure definitions
5. **`job_role_template_answers`**: Job role data responses
6. **`level_templates`**: Organizational level definitions
7. **`role_levels`**: Actual organizational hierarchy
8. **`employee_answer_files`**: File attachments for employees
9. **`scorecard_templates`** (NEW): Scorecard template definitions
   - **Purpose**: Defines scorecard form structure and field configurations
   - **Structure**: JSON-based template with groups and fields
   - **Default Fields**: Six required fields for performance tracking
   - **Company Isolation**: Each company has independent template configurations

10. **`scorecard_template_answers`** (NEW): Scorecard data responses
    - **Purpose**: Stores actual scorecard data based on template structure
    - **Structure**: JSON-based answers with field mappings
    - **Unique IDs**: Auto-generated scorecard unique identifiers (scid-YYYYMMDD-{8-char-random})
    - **Company Isolation**: Each company has independent scorecard data
    - **Soft Deletes**: Uses `deleted` flag for data retention
    - **Assignment System**: Username-based assignment with `assigned_employee_username` and `created_by` columns
    - **Parent-Child Relationships**: `parent_scorecard_id` for hierarchical scorecard management

11. **`scorecard_evaluations`** (NEW): Scorecard evaluation data
    - **Purpose**: Stores scorecard evaluations with grades, notes, and performance periods
    - **Structure**: Direct field storage with evaluation metadata
    - **Fields**: `scorecard_unique_id`, `evaluator_username`, `evaluated_employee_username`, `performance_period`, `period_value`, `grade`, `notes`, `evaluation_date`, `status`, `deleted`
    - **Company Isolation**: Each company has independent evaluation data
    - **Soft Deletes**: Uses `deleted` flag for data retention
    - **Period Types**: Supports Monthly and Quarterly evaluation periods
    - **Period Locking**: Once a period type is set for a scorecard, all future evaluations must use the same type

#### Template System
- **Dynamic Fields**: Custom field definitions stored as JSON
- **Company Isolation**: Multi-tenant architecture with company-specific data
- **Flexible Structure**: Configurable forms and data collection

### Data Relationships
```
Company → Templates → Answers → Files
   ↓           ↓        ↓       ↓
Users → EmployeeTemplates → EmployeeAnswers → AnswerFiles
   ↓           ↓              ↓
JobRoleTemplates → JobRoleAnswers
   ↓
LevelTemplates → RoleLevels
   ↓
ScorecardTemplates → ScorecardAnswers (NEW)
```

## Docker Configuration

### Development Environment Setup
The system now includes comprehensive Docker configuration for development:

#### **Frontend Docker Configuration**
- **`docker-compose-development.yml`**: Frontend service configuration
  - Port mapping: `5001:5001`
  - Volume mounts: `.vite:/app/.vite`
  - Environment variables: `CHOKIDAR_USEPOLLING=true`, `WATCHPACK_POLLING=true`
- **`.docker/Dockerfile.development`**: Frontend development image
  - Exposed port: `5001`
  - Command: `npm run dev -- --host 0.0.0.0 --port 5001`

#### **Backend Docker Configuration**
- **`docker/docker-compose.yml`**: Backend service configuration
  - Port mapping: `97:80`
  - Volume mounting for source code

#### **Environment Configuration**
- **`.env.development`**: Frontend environment variables
  ```
  VITE_PORT=5001
  NODE_ENV=development
  VITE_API_BASE_URL=http://localhost:97/api
  ```

#### **Vite Configuration**
- **`vite.config.js`**: Development server configuration
  - Proxy configuration for API calls
  - Hot reload optimizations
  - Server port and HMR settings

### Development Scripts
- **`start-dev.sh`**: Bash script for development environment startup
- **`start-dev.bat`**: Windows batch script for development environment startup

## API Endpoints

### Authentication
- `POST /api/users/login.json` - User authentication (⚠️ INCOMPLETE)
- `GET /api/users` - User listing (authenticated)

### Employee Management
- `GET /api/employees/get-employees` - Employee listing
- `POST /api/employees/add-employee` - Employee creation
- `PUT /api/employees/update-employee` - Employee updates
- `DELETE /api/employees/delete-employee` - Employee deletion

### Job Role Management
- `GET /api/job-roles/get-job-roles` - Job role listing
- `POST /api/job-roles/add-job-role` - Job role creation
- `PUT /api/job-roles/update-job-role` - Job role updates
- `DELETE /api/job-roles/delete-job-role` - Job role deletion

### Template Management
- **Employee Templates**: `/api/employee-templates/` endpoints
- **Job Role Templates**: `/api/job-role-templates/` endpoints
- **Level Templates**: `/api/templates-settings/` endpoints
- **Scorecard Templates** (NEW): `/api/scorecard-templates/` endpoints

### Scorecard Management (NEW)
- `GET /api/scorecards/tableHeaders.json` - Get table headers for scorecard listing
- `GET /api/scorecards/getScorecardTemplate.json` - Get template for add form
- `GET /api/scorecards/getScorecardsData.json` - Get scorecards with pagination, search, sorting (filtered by created_by)
- `POST /api/scorecards/addScorecard.json` - Create new scorecard (assigns current user as assigned_employee_username and created_by)
- `POST /api/scorecards/deleteScorecard.json` - Soft delete scorecard
- `POST /api/scorecards/getScorecardData.json` - Get scorecard data for view/edit
- `POST /api/scorecards/updateScorecard.json` - Update existing scorecard
- `GET /api/scorecards/getMyScorecardsData.json` - Get personal scorecards for logged-in user (filtered by assigned_employee_username)
- `GET /api/scorecards/getMyTeamScorecardsData.json` - Get team scorecards (child scorecards of parent scorecards assigned to current user)
- `POST /api/scorecards/createChildScorecards.json` - Create and assign child scorecards (uses username-based assignment)

### Scorecard Evaluation System (NEW)
- `POST /api/scorecard-evaluations/createScorecardEvaluation.json` - Create new scorecard evaluation
- `GET /api/scorecard-evaluations/getScorecardEvaluations.json` - Get evaluations for a specific scorecard
- `POST /api/scorecard-evaluations/deleteScorecardEvaluation.json` - Delete scorecard evaluation

### Dashboard
- `GET /api/dashboard/get-dashboard-data` - Dashboard statistics

## Security Features

### Authentication Security
- JWT tokens with RS256 algorithm
- Token expiration (8 hours)
- Password hashing with PHP's `password_verify()`
- Company-based data isolation

### API Security
- CORS configuration for cross-origin requests
- Request method validation
- Input sanitization and validation
- Company ID verification for data access

### Frontend Security
- Route protection with authentication checks
- Token expiration handling
- Secure token storage in localStorage
- Automatic logout on authentication failure

## Development and Deployment

### Development Environment
- **Backend**: CakePHP development server in Docker (port 97)
- **Frontend**: Vite dev server in Docker (port 5001) with hot reload
- **Database**: Docker container with pgAdmin access
- **Ports**: 
  - Frontend: 5001 (Vite dev server)
  - Backend: 97 (CakePHP API)
  - Database: 5433
  - pgAdmin: 8009

### Build and Deployment
- **Frontend**: Vite build process with Docker
- **Backend**: CakePHP production configuration in Docker
- **Database**: Docker containerization
- **Environment Variables**: VITE_API_BASE_URL for API endpoint

### Code Quality
- **PHP**: PHPStan, PHPCS, PHPUnit
- **JavaScript**: ESLint with React hooks rules
- **Testing**: PHPUnit for backend, component testing for frontend

## Key Business Logic

### Multi-Tenant Architecture
- Company-based data isolation
- Dynamic database connections via `getTable()` method
- Template-based customization per company
- **Dual Database Pattern**: Schema in central DB, data in company DBs

### Template System
- Dynamic form generation
- Custom field definitions
- Flexible data structure
- Company-specific configurations
- **Default Templates**: Pre-configured templates for common use cases

#### Scorecard Template System (Detailed)
- **Template Structure**: JSON-based configuration with groups and fields
- **Default Configuration**: Six required fields for performance tracking
  - **Code**: Text field for scorecard identification
  - **Strategies/Tactics**: Text field for strategic objectives
  - **Measures**: Textarea for performance metrics
  - **Deadline**: Date field for target completion
  - **Points**: Number field for scoring system
  - **Weight (%)**: Number field for importance weighting
- **Field Types Supported**: text, textarea, date, number, select, file upload
- **Validation Rules**: Required field validation, field type validation, option validation for select fields
- **API Endpoints**: 
  - `POST /scorecard-templates/addScorecardForm.json` - Create new template
  - `POST /scorecard-templates/updateScorecardForm.json` - Update existing template
  - `GET /scorecard-templates/getScorecardForm.json` - Fetch template structure
- **Database Tables**: 
  - **Central DB**: Schema definition and foreign key constraints
  - **Company DBs**: Company-specific template configurations and data

### Scorecard Management System (Complete CRUD)
- **Data Management**: Full CRUD operations for scorecard instances
- **Unique ID Generation**: Auto-generated scorecard unique identifiers
- **Template Integration**: Dynamic form generation based on saved templates
- **Validation System**: 
  - **On-Submit Validation**: No default red fields, errors only appear after submit attempt
  - **Required Field Validation**: Comprehensive validation for all field types
  - **Business Logic Validation**: Unique code validation, date validation, etc.
- **Search and Filtering**: Full-text search across scorecard fields
- **Pagination**: Efficient data loading with configurable page sizes
- **Sorting**: Multi-column sorting with consistent field mapping
- **Soft Deletes**: Data retention with `deleted` flag system
- **Company Isolation**: Complete multi-tenant data separation
- **Frontend Components**: 
  - **Management Page**: List view with actions (view, edit, delete)
  - **Add Form**: Dynamic form generation from template
  - **Edit Form**: Pre-populated form with validation
  - **View Page**: Read-only display of scorecard data
- **API Integration**: Complete RESTful API with proper error handling
- **UI Consistency**: Matches existing management page patterns (breadcrumbs, headers, responsive design)

### Organizational Management
- Hierarchical role levels
- Job role definitions
- Employee management
- Template-based data collection
- **Scorecard Management**: New template system for performance tracking

### File Management
- Employee file attachments
- Document storage
- File type validation
- Company-specific file organization

## Common Patterns and Conventions

### Backend Patterns
1. **Controller Inheritance**: All API controllers extend `ApiController`
2. **Table Access**: Dynamic table loading via `getTable()` method
3. **Response Format**: Consistent JSON response structure
4. **Error Handling**: Standardized error responses with HTTP status codes
5. **Authentication**: JWT token validation in all protected endpoints
6. **API Naming**: Consistent endpoint naming (`addXxxForm.json`, `updateXxxForm.json`, `getXxxForm.json`)

### Frontend Patterns
1. **Component Composition**: Reusable components with props
2. **Hook Usage**: Custom hooks for authentication and data fetching
3. **Material-UI**: Consistent design system implementation
4. **Form Handling**: Controlled components with validation
5. **Routing**: Protected routes with authentication checks
6. **UI Consistency**: Standardized management page layout with breadcrumbs, headers, and responsive design

### Data Flow
1. **Authentication**: JWT token generation and validation
2. **API Calls**: Axios interceptors for token management
3. **State Management**: React context for authentication state
4. **Data Fetching**: API calls with error handling and fallbacks
5. **User Experience**: Loading states, error messages, and success feedback

## Integration Points

### Backend-Frontend Integration
- RESTful API endpoints
- JWT token authentication
- CORS configuration
- JSON data exchange

### Database Integration
- CakePHP ORM with PostgreSQL
- Dynamic table access via `getTable()` method
- Company-specific connections
- Template-based schema
- **Multi-Tenant Architecture**: Central schema + company data

### External Integrations
- File upload and storage
- PDF generation (jsPDF)
- Image processing (html2canvas)
- Date handling (date-fns, dayjs)

## Performance Considerations

### Backend Performance
- Database query optimization
- Pagination for large datasets
- Connection pooling
- Caching strategies

### Frontend Performance
- Component memoization
- Lazy loading of routes
- Optimized re-renders
- Efficient state management
- **Hot Module Replacement**: Vite-based development with instant updates

### Database Performance
- Indexed queries
- Efficient joins
- Connection management
- Query optimization
- **Multi-Tenant Isolation**: Company-specific database connections

## Troubleshooting and Debugging

### Common Issues
1. **Authentication Failures**: Check JWT token expiration and format
2. **CORS Errors**: Verify backend CORS configuration
3. **Database Connections**: Ensure company ID is valid
4. **Template Errors**: Validate JSON structure in templates
5. **Hot Reload Issues**: Check Docker volume mounts and environment variables
6. **Frontend Blank Page**: Verify `VITE_API_BASE_URL` configuration

### Debug Tools
- CakePHP Debug Kit
- Browser developer tools
- PostgreSQL logs
- Docker container logs
- **Docker Commands**: `docker ps`, `docker logs`, `docker exec`

### Logging
- CakePHP logging system
- Frontend console logging
- API request/response logging
- Error tracking and reporting

## Recent Implementation Updates

### Scorecard Evaluation System (NEW)
- **Complete Evaluation System**: Full implementation of scorecard evaluation functionality with grading and notes
- **Database Schema**: 
  - `scorecard_evaluations` table in both central and company databases
  - Fields: `scorecard_unique_id`, `evaluator_username`, `evaluated_employee_username`, `performance_period`, `period_value`, `grade`, `notes`, `evaluation_date`, `status`, `deleted`
  - Migrations: `20241220000003_CreateScorecardEvaluationsTable.php` and `20241220000004_CreateScorecardEvaluationsCompanyTable.php`
- **Backend Implementation**:
  - `ScorecardEvaluationsController.php` - Complete CRUD operations for evaluations
  - `ScorecardEvaluation.php` entity and `ScorecardEvaluationsTable.php` table classes
  - API endpoints: `/scorecard-evaluations/createScorecardEvaluation.json`, `/scorecard-evaluations/getScorecardEvaluations.json`, `/scorecard-evaluations/deleteScorecardEvaluation.json`
  - Period type locking system (Monthly/Quarterly) - once set, all future evaluations must use same period type
- **Frontend Implementation**:
  - `EvaluateScorecard.jsx` - Modern evaluation interface with pseudo calendar UI
  - Modern calendar grid with hover effects and checkmarks for period selection
  - Grading form with grade input and notes textarea
  - Evaluations summary with clean table format
  - Period type locking with visual indicators
  - Integration with existing scorecard management system
- **UI Features**:
  - Modern pseudo calendar layout for quarters/months
  - Clickable periods with hover effects
  - Highlighted evaluated periods with checkmarks
  - Clean table format for evaluations summary
  - Period type locking with visual feedback
  - Responsive design matching application theme
- **Data Flow**: Scorecard → Evaluate → Period Selection → Grading → Save → Summary Display

### Enhanced View Scorecard System
- **Parent Scorecard Display**: Fixed parent scorecard code and employee name loading issues
- **Data Extraction**: Implemented proper answers flattening logic to extract `scorecard_code` from nested answers structure
- **Employee Name Resolution**: Enhanced employee lookup system to properly resolve usernames to full names
- **Loading State Management**: Fixed loading state conflicts between different data fetching functions
- **UI Improvements**:
  - Consistent parent and child scorecard display
  - Proper loading states with "Loading..." indicators
  - Clean data display without debugging clutter
  - Responsive layout for all screen sizes
- **Technical Fixes**:
  - Fixed `fetchParentScorecard` to use `getScorecardData.json` for complete data
  - Implemented answers flattening logic matching main scorecard pattern
  - Resolved loading state management conflicts
  - Enhanced error handling and fallback logic

### My Team Scorecards Page Enhancements
- **Action Column Implementation**: Added comprehensive action buttons (View, Edit, Delete, Evaluate)
- **Breadcrumb Navigation**: Dynamic breadcrumb adjustment based on navigation source
- **Tooltip Integration**: Added tooltips to all action buttons for better UX
- **Evaluation Integration**: Direct navigation to evaluation page from scorecard list
- **UI Consistency**: Maintained established management page patterns
- **Navigation Flow**: Seamless navigation between list, view, edit, and evaluate pages

### Child Scorecard System (NEW)
- **Parent-Child Relationships**: Complete implementation of hierarchical scorecard system
- **Employee Assignment**: System for assigning scorecards to specific employees using usernames
- **Database Schema**: Added `parent_scorecard_id`, `assigned_employee_username`, and `created_by` columns
- **Frontend Components**:
  - `MyScorecards.jsx` - Personal scorecard management with tabbed interface
  - `AssignChildScorecardsDialog.jsx` - Dialog for creating and assigning child scorecards
- **Backend Features**:
  - `createChildScorecards()` method for creating child scorecards
  - `getMyScorecardsData()` and `getMyTeamScorecardsData()` for personal/team views
  - Employee assignment using usernames instead of unique IDs
  - Parent scorecard tracking and navigation
  - Username-based assignment system with proper validation
- **UI Features**:
  - Tabbed interface (My Scorecards, My Team Scorecards)
  - Assigned Employee column showing employee names (resolved from usernames)
  - Parent Scorecard column with navigation buttons
  - Assign button for creating child scorecards
  - Consistent UI for parent and child scorecard displays
- **Data Flow**: Parent Scorecard → Assign Child → Employee Assignment → Team Management

### My Scorecards Page (NEW)
- **Personal Scorecard Management**: Dedicated page for individual scorecard management
- **Tabbed Interface**: 
  - "My Scorecards" tab - Personal scorecards assigned to logged-in user
  - "My Team Scorecards" tab - Child scorecards assigned to team members
- **Features**:
  - Search, pagination, and sorting functionality
  - Employee name display for assigned scorecards
  - Parent scorecard code display with navigation
  - Assign button for creating new child scorecards
- **Navigation**: Added to main drawer under "Scorecard Management"
- **UI Consistency**: Matches established management page patterns

### Enhanced View Scorecard Page
- **Assigned Employee Display**: Shows the employee assigned to the scorecard
- **Parent Scorecard Navigation**: Displays parent scorecard code with view button
- **Child Scorecards List**: Shows all child scorecards with navigation buttons
- **Employee Lookup**: Fetches employee names using unique IDs
- **Data Integration**: Seamless integration with parent/child scorecard system

### Database Schema Updates
- **Migration Files**:
  - `20241220000000_AddChildScorecardFields.php` - Added parent_scorecard_id and assigned_employee_id columns
  - `20241220000001_UpdateAssignedEmployeeIdType.php` - Changed assigned_employee_id to VARCHAR(255)
  - `20241220000002_UpdateScorecardAssignmentSystem.php` - Updated to username-based assignment system
  - `20241220000003_CreateScorecardEvaluationsTable.php` - Created scorecard_evaluations table in central database
  - `20241220000004_CreateScorecardEvaluationsCompanyTable.php` - Created scorecard_evaluations table in company databases
- **Column Types**:
  - `parent_scorecard_id`: INTEGER (references parent scorecard)
  - `assigned_employee_username`: VARCHAR(255) (stores employee username)
  - `created_by`: VARCHAR(255) (stores username of scorecard creator)
- **Data Consistency**: All scorecards now use usernames for assignment and creation tracking

### Username-Based Assignment System (NEW)
- **System Overhaul**: Complete migration from employee unique IDs to usernames for scorecard assignment
- **Database Changes**:
  - Renamed `assigned_employee_id` to `assigned_employee_username` (VARCHAR(255))
  - Added `created_by` column (VARCHAR(255)) to track scorecard creators
  - Updated all related database queries and validations
- **Backend Implementation**:
  - Updated `ScorecardsController.php` methods to use username-based assignment
  - Modified `addScorecard()` to save current user as both `assigned_employee_username` and `created_by`
  - Updated `createChildScorecards()` to use selected employee username for assignment
  - Enhanced `getMyScorecardsData()` to filter by `assigned_employee_username`
  - Updated `getMyTeamScorecardsData()` to filter parent scorecards by `assigned_employee_username`
  - Modified `getScorecardsData()` to filter by `created_by` for "Scorecards" page
  - Added `validateEmployeeExistsByUsername()` method for username validation
  - Implemented `generateScorecardUniqueId()` for consistent child scorecard ID generation
- **Frontend Implementation**:
  - Updated `MyScorecards.jsx` to use `assigned_employee_username` for display
  - Modified `ViewScorecard.jsx` to show employee names resolved from usernames
  - Updated `AssignChildScorecardsDialog.jsx` to send usernames instead of IDs
  - Enhanced `getEmployeeName()` functions to lookup employees by username
  - Fixed employee data fetching to include username field in API responses
- **UI Consistency Improvements**:
  - Made parent and child scorecard displays consistent in `ViewScorecard.jsx`
  - Standardized card-based layout for both parent and child scorecards
  - Consistent typography, spacing, and button styling across displays
- **Data Flow**:
  - **Add Scorecard**: Current user → `assigned_employee_username` + `created_by`
  - **Assign Child**: Selected employee → `assigned_employee_username`
  - **My Scorecards**: Filter by `assigned_employee_username` = current user
  - **My Team Scorecards**: Filter parent scorecards by `assigned_employee_username` = current user
  - **Scorecards**: Filter by `created_by` = current user
- **Employee Lookup**: System now resolves usernames to employee names for display
- **Validation**: Comprehensive username validation in company database

### Authentication and User Management Fixes
- **Username Integration**: Seamless integration of username-based assignment with existing auth system
- **Employee Data Enhancement**: Updated employee APIs to include username field in responses
- **Error Handling**: Improved error handling for username validation and employee lookup
- **Data Integrity**: Ensures all scorecards have proper username-based assignment

### Sorting and Search Improvements
- **Fixed Sorting Mechanism**: Resolved issues with scorecard sorting functionality
- **Field ID Mapping**: Proper mapping between frontend field IDs and backend sorting
- **Search Functionality**: Enhanced search across all scorecard fields
- **Pagination**: Improved pagination with proper data loading

### Scorecard Template System (NEW)
- **Complete Backend Implementation**: Controller, Model, Entity, and Table classes
- **Frontend Component**: `ScorecardTemplateSettings.jsx` with consistent UI patterns
- **Database Tables**: `scorecard_templates` in both central and company databases
- **Default Template**: Six required fields for scorecard management
- **API Integration**: Full CRUD operations with proper endpoint naming
- **Template Structure**: JSON-based dynamic form configuration with groups and fields
- **Validation**: Comprehensive form validation for required fields and field types
- **Default Fields**: Code, Strategies/Tactics, Measures, Deadline, Points, Weight (%)
- **Field Types**: text, textarea, date, number, select, file upload support
- **Responsive Design**: Table view for desktop, cards for mobile following established patterns

### Scorecard Management System (Complete Implementation)
- **Full CRUD Operations**: Complete Create, Read, Update, Delete functionality
- **Backend Controllers**: 
  - `ScorecardsController.php` (1840+ lines) with comprehensive API endpoints
  - `ScorecardTemplateAnswersTable.php` for data management
  - `ScorecardTemplateAnswer.php` entity for data validation
- **Frontend Components**:
  - `Scorecards.jsx` - Management listing page with pagination, search, sorting
  - `AddScorecard.jsx` - Dynamic form generation from template
  - `EditScorecard.jsx` - Pre-populated editing with on-submit validation
  - `ViewScorecard.jsx` - Read-only detail view with assigned employee, parent/child scorecards
  - `MyScorecards.jsx` - Personal scorecard management with tabs (My Scorecards, My Team Scorecards)
  - `AssignChildScorecardsDialog.jsx` - Dialog for creating and assigning child scorecards
  - `ScorecardHierarchy.jsx` - Hierarchical organizational view of all scorecards with expand/collapse functionality
- **Database Tables**: `scorecard_template_answers` in both central and company databases
- **Database Schema Updates**:
  - Added `parent_scorecard_id` (INTEGER) for child scorecard relationships
  - Added `assigned_employee_id` (VARCHAR(255)) for employee assignment using unique IDs
- **API Endpoints**: Complete RESTful API with 9 endpoints for all operations
- **Child Scorecard System**: 
  - Parent-child scorecard relationships
  - Employee assignment system using unique IDs
  - Team scorecard management
  - Parent scorecard tracking and navigation
- **Validation System**: On-submit validation preventing default red fields
- **UI Consistency**: Matches existing management page patterns exactly
- **Navigation Integration**: Added to main drawer with proper routing
- **Data Flow**: Template → Form Generation → Data Collection → Storage → Display
- **Error Handling**: Comprehensive error handling with user-friendly messages
- **Performance**: Efficient pagination, search, and sorting for large datasets
- **Employee Assignment**: Automatic assignment of logged-in user for new scorecards

### Scorecard Hierarchy System (NEW)
- **Hierarchical Display**: Visual organizational structure showing parent-child scorecard relationships
- **Interactive Navigation**: Expand/collapse functionality with circular plus/minus buttons
- **Visual Hierarchy**: Purple connecting lines and indentation to show relationships
- **Data Integration**: 
  - Fetches all scorecards using `getScorecardsData.json` endpoint
  - Resolves employee usernames to full names using `getEmployees.json`
  - Builds hierarchy using `parent_scorecard_id` relationships
- **UI Features**:
  - Search functionality across all scorecard fields
  - Consistent header with breadcrumbs and back navigation
  - Responsive design matching existing management pages
  - Loading states and error handling
  - **Permission-Based Actions**: Edit button only shows for scorecards created by current user
  - **Clean Layout**: Child scorecards (no children) display without expand buttons, text aligned left
- **Technical Implementation**:
  - `buildHierarchy()` function creates parent-child mapping
  - `renderScorecardItem()` recursively renders hierarchy with proper indentation
  - `useCallback` and `useMemo` for performance optimization
  - `safeRequest` wrapper for consistent API error handling
  - **Authentication Integration**: Uses `useAuth` hook for current user data
  - **Permission Logic**: `currentUsername && scorecard.created_by === currentUsername`
- **Backend Integration**: 
  - Modified `ScorecardsController::getScorecardsData()` to include `assigned_employee_username`, `parent_scorecard_id`, and `created_by`
  - Proper data extraction using `getDataForHeader()` helper function
  - **No Filtering**: Returns ALL scorecards for hierarchy view (not filtered by creator)
  - **Complete Data**: Includes `created_by` field in processed response data
- **Visual Design**:
  - Purple circular expand/collapse buttons for items with children (always visible)
  - Grey circular indicators for items without children
  - Purple connecting lines with connection dots for hierarchy visualization
  - Proper indentation and spacing for clear hierarchy display
  - **Conditional UI**: Expand buttons only appear for parent scorecards with children
- **Navigation Integration**:
  - **View Button**: Navigates to `/scorecards/view/{id}` with hierarchy state
  - **Edit Button**: Navigates to `/scorecards/edit/{id}` with hierarchy state (creator only)
  - **Breadcrumb Support**: ViewScorecard and EditScorecard handle navigation from hierarchy
  - **Back Button Logic**: Returns to hierarchy page when navigating back

### Docker Development Environment
- **Hot Reload Configuration**: Vite HMR with Docker volume mounts
- **Environment Variables**: Proper configuration for development
- **Port Management**: Consistent port mapping across services
- **Development Scripts**: Automated startup scripts for Windows and Unix

### Multi-Tenant Database Architecture
- **Dual Database Pattern**: Schema in central DB, data in company DBs
- **Dynamic Table Access**: `getTable()` method for company-specific connections
- **Foreign Key Integrity**: Central database maintains referential constraints
- **Company Isolation**: Each company gets identical schema with isolated data

### Authentication System Issues
- **Current State**: Login method incomplete, missing company_id and authentication identity
- **Impact**: Template operations may fail due to missing company_id
- **Required Fix**: Complete the authentication flow in `UsersController::login()`

## Recent Implementation Updates (Latest)

### ScorecardHierarchy Component Enhancements
- **UI Improvements**:
  - **Always Visible Expand Buttons**: Plus/minus buttons now always visible, not just on hover
  - **Clean Child Layout**: Child scorecards (no children) display without expand buttons, text aligned left
  - **Purple Button Styling**: Consistent purple color for expand/collapse buttons regardless of hover state
  - **Modern Icons**: Replaced expand/collapse icons with intuitive plus/minus buttons

- **Permission System**:
  - **Creator-Based Editing**: Edit button only appears for scorecards created by current user
  - **Universal Viewing**: All users can view scorecard details regardless of creator
  - **Authentication Integration**: Uses `useAuth` hook to get current user information
  - **Permission Logic**: `currentUsername && scorecard.created_by === currentUsername`

- **Navigation Enhancements**:
  - **Functional Action Buttons**: View and edit buttons now properly navigate to respective pages
  - **State-Based Navigation**: Passes `{ from: 'hierarchy' }` state for proper breadcrumb handling
  - **Breadcrumb Integration**: ViewScorecard and EditScorecard components handle hierarchy navigation
  - **Smart Back Buttons**: Back buttons return to hierarchy page when navigating from hierarchy

### Backend API Fixes
- **getScorecardsData Method**:
  - **Added created_by Field**: Included in SELECT statement and processed response data
  - **Removed Creator Filter**: No longer filters by `created_by` to show all scorecards in hierarchy
  - **Complete Data Response**: Returns all necessary fields including `assigned_employee_username`, `parent_scorecard_id`, and `created_by`
  - **Proper Data Processing**: `created_by` field included in `$processedRecord` array

- **Permission System Backend**:
  - **Database Integration**: `created_by` field properly saved and retrieved from database
  - **API Response**: Complete scorecard data with creator information
  - **Multi-User Support**: System supports multiple users with proper permission isolation

### Technical Fixes and Improvements
- **React Component Optimization**:
  - **Conditional Rendering**: Smart UI rendering based on data availability
  - **Performance Optimization**: Proper use of `useCallback` and `useMemo` hooks
  - **Error Handling**: Comprehensive error handling with user-friendly messages
  - **Loading States**: Proper loading indicators and error states

- **Database Schema Utilization**:
  - **Username-Based Assignment**: Proper use of `created_by` field for permission tracking
  - **Multi-Tenant Support**: Company-specific data isolation maintained
  - **Data Integrity**: Foreign key relationships and constraints preserved

- **UI/UX Consistency**:
  - **Design System Compliance**: Follows established Material-UI patterns
  - **Responsive Design**: Mobile-first approach with proper breakpoints
  - **Accessibility**: Proper tooltips and ARIA labels for better accessibility
  - **Visual Hierarchy**: Clear distinction between parent and child scorecards

## Scorecard System Implementation Details

### Backend Implementation Patterns
1. **Controller Structure**: Follows existing patterns from `EmployeesController.php` and `JobRolesController.php`
2. **Table Access**: Uses `getTable()` method for dynamic company-specific database connections
3. **Validation**: Comprehensive input validation with business rule enforcement
4. **Error Handling**: Standardized error responses with proper HTTP status codes
5. **JSONB Handling**: Proper handling of JSONB fields with type checking before `json_decode()`
6. **Soft Deletes**: Uses `deleted` flag instead of permanent deletion
7. **Unique ID Generation**: Auto-generated unique identifiers for scorecard instances

### Frontend Implementation Patterns
1. **Component Structure**: Matches existing management page patterns exactly
2. **Validation System**: On-submit validation preventing default red fields
3. **State Management**: Uses React hooks for form state and validation
4. **API Integration**: Centralized Axios instance with proper error handling
5. **Routing**: Protected routes with proper navigation patterns
6. **UI Consistency**: Standardized breadcrumbs, headers, and responsive design
7. **Form Generation**: Dynamic form creation based on template structure

### Database Schema Implementation
1. **Multi-Tenant Architecture**: Dual database pattern (central schema + company data)
2. **JSONB Fields**: Flexible data storage with proper type handling
3. **Foreign Key Constraints**: Maintained in central database for referential integrity
4. **Company Isolation**: Complete data separation between companies
5. **Migration System**: Phinx migrations for schema management

### Key Technical Solutions
1. **JSONB Type Handling**: Fixed `json_decode()` errors by checking field types before decoding
2. **Validation Timing**: Implemented `validationAttempted` state to prevent default validation errors
3. **Data Mapping**: Proper field mapping between frontend and backend data structures
4. **Search Implementation**: Full-text search across JSONB fields with proper indexing
5. **Pagination**: Efficient data loading with proper offset/limit handling
6. **Sorting**: Multi-column sorting with consistent field mapping
7. **Employee ID Management**: 
   - Standardized use of `employee_unique_id` (string) for all scorecard assignments
   - Added fallback logic for missing `employee_unique_id` in authentication data
   - Database schema update to support VARCHAR(255) for employee IDs
8. **Child Scorecard System**:
   - Parent-child relationship management using `parent_scorecard_id`
   - Employee assignment system with unique ID tracking
   - Team scorecard management and navigation
9. **Authentication Fixes**:
   - Fallback logic for missing employee data in auth results
   - Consistent employee ID usage across all scorecard operations
   - Error handling for authentication edge cases
10. **UI/UX Improvements**:
    - Tabbed interface for personal vs team scorecard management
    - Employee name display and parent scorecard navigation
    - Consistent breadcrumb navigation across all scorecard pages
    - Responsive design with proper mobile support
11. **Scorecard Hierarchy System**:
    - Fixed infinite loop issues with `useCallback` and `useEffect` dependencies
    - Resolved React Hooks order violations by moving all hooks to component top
    - Implemented proper hierarchy building using `parent_scorecard_id` relationships
    - Added visual hierarchy indicators (purple lines, connection dots, indentation)
    - Fixed expand button visibility issues with explicit CSS properties
    - Enhanced data fetching to include `assigned_employee_username`, `parent_scorecard_id`, and `created_by`
    - Implemented recursive rendering for proper parent-child display
    - Added performance optimizations with `useMemo` and `useCallback`
    - **Latest UI Improvements**: Always visible plus/minus expand buttons, clean child layout
    - **Permission System**: Creator-based edit button visibility with proper authentication integration
    - **Navigation Integration**: Functional view/edit buttons with proper breadcrumb and back button handling
    - **Backend API Fixes**: Complete `created_by` field integration in SELECT and processed response data

### API Endpoint Structure
```
GET  /scorecards/tableHeaders.json          - Get table headers
GET  /scorecards/getScorecardTemplate.json  - Get template for forms
GET  /scorecards/getScorecardsData.json     - List with pagination/search/sort
POST /scorecards/addScorecard.json          - Create new scorecard
POST /scorecards/deleteScorecard.json       - Soft delete scorecard
POST /scorecards/getScorecardData.json      - Get single scorecard data
POST /scorecards/updateScorecard.json       - Update existing scorecard
GET  /scorecards/getMyScorecardsData.json   - Get personal scorecards
GET  /scorecards/getMyTeamScorecardsData.json - Get team scorecards
POST /scorecards/createChildScorecards.json - Create child scorecards
```

### File Structure
```
Backend:
├── src/Controller/Api/ScorecardsController.php
├── src/Controller/Api/ScorecardEvaluationsController.php
├── src/Model/Entity/ScorecardTemplateAnswer.php
├── src/Model/Entity/ScorecardEvaluation.php
├── src/Model/Table/ScorecardTemplateAnswersTable.php
├── src/Model/Table/ScorecardEvaluationsTable.php
└── database/migrations/
    ├── 20241220000000_AddChildScorecardFields.php
    ├── 20241220000001_UpdateAssignedEmployeeIdType.php
    ├── 20241220000003_CreateScorecardEvaluationsTable.php
    └── 20241220000004_CreateScorecardEvaluationsCompanyTable.php

Frontend:
├── src/components/Scorecards.jsx
├── src/components/AddScorecard.jsx
├── src/components/EditScorecard.jsx
├── src/components/ViewScorecard.jsx
├── src/components/EvaluateScorecard.jsx
├── src/components/MyScorecards.jsx
├── src/components/AssignChildScorecardsDialog.jsx
├── src/components/ScorecardHierarchy.jsx
└── src/components/ScorecardTemplateSettings.jsx
```

This guide provides a comprehensive understanding of the Scorecard Trakker codebase structure, architecture, and implementation details for AI-assisted development and maintenance. The system has evolved significantly with the addition of:

- **Complete Scorecard Management System**: Full CRUD operations with template-based dynamic forms
- **Scorecard Evaluation System**: Complete evaluation functionality with grading, notes, and period management
- **Username-Based Assignment System**: Complete migration from employee IDs to usernames for scorecard assignment and creation tracking
- **Child Scorecard System**: Hierarchical scorecard management with username-based employee assignment
- **Scorecard Hierarchy System**: Visual organizational view with expand/collapse functionality, connecting lines, and proper parent-child relationships
- **My Scorecards Page**: Personal and team scorecard management with tabbed interface
- **Enhanced View Scorecard**: Comprehensive scorecard details with parent/child navigation, evaluations summary, and consistent UI
- **Modern Evaluation Interface**: Pseudo calendar UI with period selection, grading forms, and period type locking
- **Database Schema Updates**: Support for parent-child relationships, username-based assignment, creation tracking, and evaluations
- **Authentication Improvements**: Robust username-based assignment with proper employee lookup
- **UI/UX Enhancements**: Consistent design patterns, responsive layouts, unified parent/child scorecard displays, modern evaluation interface, and hierarchical visualization
- **Employee Data Integration**: Enhanced employee APIs with username field support for proper name resolution
- **Period Type Locking**: Once a period type (Monthly/Quarterly) is set for a scorecard, all future evaluations must use the same type
- **Technical Fixes**: Resolved parent scorecard data loading, employee name resolution, loading state management, React Hooks order violations, infinite loops, and hierarchy rendering issues

The codebase now supports a complete organizational management workflow from template configuration to scorecard creation, username-based assignment, team management, and performance evaluation, all while maintaining the established multi-tenant architecture and design patterns. The system provides three distinct views:
- **Scorecards**: All scorecards created by the current user (filtered by `created_by`)
- **My Scorecards**: All scorecards assigned to the current user (filtered by `assigned_employee_username`)
- **My Team Scorecards**: All child scorecards whose parents are assigned to the current user

The evaluation system adds a fourth dimension:
- **Evaluate Scorecard**: Performance evaluation with period selection, grading, and notes management
