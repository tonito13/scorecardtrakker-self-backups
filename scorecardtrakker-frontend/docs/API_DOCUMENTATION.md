# Scorecard Trakker API Documentation

## Overview

This document provides comprehensive API documentation for the Scorecard Trakker system. The frontend communicates with a backend API to manage organizational data, employee information, and system operations.

## Base Configuration

### API Base URL
```
http://localhost:96/api
```

### Authentication
- **Type**: Bearer Token (JWT)
- **Header**: `Authorization: Bearer <token>`
- **Storage**: localStorage

### Content Types
- **JSON**: `application/json` (default)
- **Form Data**: `multipart/form-data` (file uploads)

## Authentication Endpoints

### Login
**POST** `/users/login.json`

Authenticate user and receive access token.

#### Request
```javascript
// Form Data
{
  username: "string",
  password: "string"
}
```

#### Response
```json
{
  "token": "jwt_token_string",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@company.com",
    "role": "admin",
    "permissions": ["read", "write", "admin"]
  }
}
```

#### Error Response
```json
{
  "error": "Invalid credentials",
  "status": 401
}
```

### Logout
**POST** `/users/logout.json`

Invalidate current session token.

#### Request
```javascript
// Headers
Authorization: Bearer <token>
```

#### Response
```json
{
  "message": "Logged out successfully",
  "status": 200
}
```

## Employee Management

### Get All Employees
**GET** `/employees.json`

Retrieve list of all employees.

#### Query Parameters
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)
- `search`: Search term for employee name/ID
- `department`: Filter by department
- `status`: Filter by employment status

#### Response
```json
{
  "employees": [
    {
      "id": 1,
      "unique_id": "EMP001",
      "first_name": "John",
      "last_name": "Doe",
      "email": "john.doe@company.com",
      "phone": "+1234567890",
      "department": "Engineering",
      "job_role": "Software Engineer",
      "hire_date": "2023-01-15",
      "status": "active",
      "manager_id": 2,
      "created_at": "2023-01-15T10:00:00Z",
      "updated_at": "2023-06-20T14:30:00Z"
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_items": 100,
    "items_per_page": 20
  }
}
```

### Get Employee by ID
**GET** `/employees/{employee_id}.json`

Retrieve specific employee details.

#### Response
```json
{
  "employee": {
    "id": 1,
    "unique_id": "EMP001",
    "personal_info": {
      "first_name": "John",
      "last_name": "Doe",
      "email": "john.doe@company.com",
      "phone": "+1234567890",
      "address": "123 Main St, City, State",
      "emergency_contact": {
        "name": "Jane Doe",
        "relationship": "Spouse",
        "phone": "+1234567891"
      }
    },
    "employment_info": {
      "hire_date": "2023-01-15",
      "status": "active",
      "department": "Engineering",
      "job_role_id": 5,
      "job_role": "Software Engineer",
      "manager_id": 2,
      "salary": 75000,
      "employment_type": "full_time"
    },
    "movements": [
      {
        "id": 1,
        "type": "promotion",
        "from_role": "Junior Developer",
        "to_role": "Software Engineer",
        "effective_date": "2023-06-01",
        "reason": "Performance excellence"
      }
    ]
  }
}
```

### Create Employee
**POST** `/employees.json`

Create a new employee record.

#### Request
```json
{
  "employee": {
    "first_name": "Jane",
    "last_name": "Smith",
    "email": "jane.smith@company.com",
    "phone": "+1234567892",
    "department": "Marketing",
    "job_role_id": 3,
    "hire_date": "2023-07-01",
    "manager_id": 1,
    "salary": 65000,
    "employment_type": "full_time"
  }
}
```

#### Response
```json
{
  "employee": {
    "id": 2,
    "unique_id": "EMP002",
    "message": "Employee created successfully"
  }
}
```

### Update Employee
**PUT** `/employees/{employee_id}.json`

Update existing employee information.

#### Request
```json
{
  "employee": {
    "first_name": "Jane",
    "last_name": "Smith-Jones",
    "email": "jane.smith@company.com",
    "phone": "+1234567892",
    "department": "Marketing",
    "job_role_id": 4,
    "salary": 70000
  }
}
```

#### Response
```json
{
  "employee": {
    "id": 2,
    "message": "Employee updated successfully"
  }
}
```

### Delete Employee
**DELETE** `/employees/{employee_id}.json`

Soft delete employee record.

#### Response
```json
{
  "message": "Employee deleted successfully"
}
```

## Employee Movements

### Get Employee Movements
**GET** `/employees/{employee_id}/movements.json`

Retrieve movement history for specific employee.

#### Response
```json
{
  "movements": [
    {
      "id": 1,
      "employee_id": 1,
      "movement_type": "promotion",
      "from_role": "Junior Developer",
      "to_role": "Software Engineer",
      "from_department": "Engineering",
      "to_department": "Engineering",
      "effective_date": "2023-06-01",
      "reason": "Performance excellence",
      "approved_by": "Manager Name",
      "created_at": "2023-05-15T10:00:00Z"
    }
  ]
}
```

### Create Movement
**POST** `/employees/{employee_id}/movements.json`

Record new employee movement.

#### Request
```json
{
  "movement": {
    "movement_type": "transfer",
    "from_role": "Software Engineer",
    "to_role": "Senior Software Engineer",
    "from_department": "Engineering",
    "to_department": "Engineering",
    "effective_date": "2023-08-01",
    "reason": "Career advancement",
    "approved_by": "Manager Name"
  }
}
```

## Job Roles

### Get All Job Roles
**GET** `/job_roles.json`

Retrieve all job roles.

#### Response
```json
{
  "job_roles": [
    {
      "id": 1,
      "unique_id": "JR001",
      "title": "Software Engineer",
      "department": "Engineering",
      "level": "Mid",
      "description": "Develop and maintain software applications",
      "requirements": ["JavaScript", "React", "Node.js"],
      "salary_range": {
        "min": 60000,
        "max": 90000
      },
      "created_at": "2023-01-01T00:00:00Z"
    }
  ]
}
```

### Create Job Role
**POST** `/job_roles.json`

Create new job role.

#### Request
```json
{
  "job_role": {
    "title": "Product Manager",
    "department": "Product",
    "level": "Senior",
    "description": "Lead product development and strategy",
    "requirements": ["Product Management", "Agile", "Analytics"],
    "salary_range": {
      "min": 80000,
      "max": 120000
    }
  }
}
```

## Organizational Chart

### Get Org Chart Data
**GET** `/org_chart.json`

Retrieve organizational structure data.

#### Response
```json
{
  "org_chart": {
    "nodes": [
      {
        "id": 1,
        "name": "CEO",
        "title": "Chief Executive Officer",
        "department": "Executive",
        "level": 1,
        "parent_id": null
      },
      {
        "id": 2,
        "name": "CTO",
        "title": "Chief Technology Officer",
        "department": "Technology",
        "level": 2,
        "parent_id": 1
      }
    ],
    "relationships": [
      {
        "from": 1,
        "to": 2,
        "type": "reports_to"
      }
    ]
  }
}
```

## Routines & Workloads

### Get Routines
**GET** `/routines.json`

Retrieve all routines.

#### Response
```json
{
  "routines": [
    {
      "id": 1,
      "unique_id": "R001",
      "title": "Daily Standup",
      "description": "Daily team synchronization meeting",
      "frequency": "daily",
      "duration": 15,
      "assigned_to": [1, 2, 3],
      "department": "Engineering",
      "status": "active"
    }
  ]
}
```

### Get Workloads
**GET** `/workloads.json`

Retrieve all workloads.

#### Response
```json
{
  "workloads": [
    {
      "id": 1,
      "unique_id": "WL001",
      "title": "Feature Development",
      "description": "Develop new application features",
      "assigned_to": 1,
      "estimated_hours": 40,
      "actual_hours": 35,
      "status": "in_progress",
      "due_date": "2023-08-31"
    }
  ]
}
```

## Guidelines & Policies

### Get Guidelines
**GET** `/guidelines.json`

Retrieve all guidelines.

#### Response
```json
{
  "guidelines": [
    {
      "id": 1,
      "unique_id": "G001",
      "title": "Code Review Guidelines",
      "content": "All code changes must be reviewed by at least one team member...",
      "category": "Development",
      "version": "1.0",
      "created_by": 1,
      "created_at": "2023-01-01T00:00:00Z"
    }
  ]
}
```

### Get Policies
**GET** `/policies.json`

Retrieve all policies.

#### Response
```json
{
  "policies": [
    {
      "id": 1,
      "unique_id": "P001",
      "title": "Remote Work Policy",
      "content": "Employees may work remotely up to 3 days per week...",
      "category": "HR",
      "version": "2.0",
      "effective_date": "2023-01-01",
      "created_by": 1,
      "created_at": "2023-01-01T00:00:00Z"
    }
  ]
}
```

## Special Projects

### Get Special Projects
**GET** `/special_projects.json`

Retrieve all special projects.

#### Response
```json
{
  "special_projects": [
    {
      "id": 1,
      "unique_id": "SP001",
      "title": "Digital Transformation Initiative",
      "description": "Company-wide digital transformation project",
      "start_date": "2023-01-01",
      "end_date": "2023-12-31",
      "status": "active",
      "project_manager": 1,
      "team_members": [2, 3, 4],
      "budget": 500000,
      "progress": 65
    }
  ]
}
```

## Settings & Templates

### Get Template Settings
**GET** `/settings/templates.json`

Retrieve all template configurations.

#### Response
```json
{
  "templates": {
    "employee": {
      "fields": [
        {
          "name": "first_name",
          "label": "First Name",
          "type": "text",
          "required": true,
          "validation": "string"
        },
        {
          "name": "email",
          "label": "Email",
          "type": "email",
          "required": true,
          "validation": "email"
        }
      ]
    },
    "job_role": {
      "fields": [
        {
          "name": "title",
          "label": "Job Title",
          "type": "text",
          "required": true
        }
      ]
    }
  }
}
```

### Update Template Settings
**PUT** `/settings/templates.json`

Update template configurations.

#### Request
```json
{
  "template_type": "employee",
  "fields": [
    {
      "name": "first_name",
      "label": "First Name",
      "type": "text",
      "required": true
    }
  ]
}
```

## Error Handling

### Standard Error Response
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  },
  "status": 400
}
```

### Common Error Codes
- `400`: Bad Request - Invalid input data
- `401`: Unauthorized - Authentication required
- `403`: Forbidden - Insufficient permissions
- `404`: Not Found - Resource not found
- `422`: Unprocessable Entity - Validation errors
- `500`: Internal Server Error - Server error

## Rate Limiting

- **Requests per minute**: 100
- **Burst limit**: 200 requests
- **Rate limit header**: `X-RateLimit-Remaining`

## Pagination

All list endpoints support pagination with the following parameters:

- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)

### Pagination Response
```json
{
  "data": [...],
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_items": 100,
    "items_per_page": 20,
    "has_next": true,
    "has_prev": false
  }
}
```

## Webhooks (Future Feature)

Webhooks will be available for real-time notifications of:
- Employee creation/updates
- Movement changes
- Policy updates
- Project status changes

---

*This documentation is maintained by the Scorecard Trakker development team.* 