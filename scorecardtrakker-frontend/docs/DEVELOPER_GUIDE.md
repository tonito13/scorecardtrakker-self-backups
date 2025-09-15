# Scorecard Trakker Developer Guide

## Table of Contents
1. [Development Environment Setup](#development-environment-setup)
2. [Project Structure](#project-structure)
3. [Component Architecture](#component-architecture)
4. [State Management](#state-management)
5. [API Integration](#api-integration)
6. [Routing & Navigation](#routing--navigation)
7. [Styling & Theming](#styling--theming)
8. [Testing](#testing)
9. [Deployment](#deployment)
10. [Code Standards](#code-standards)

## Development Environment Setup

### Prerequisites
- **Node.js**: Version 20 or higher
- **npm**: Version 8 or higher
- **Git**: For version control
- **VS Code**: Recommended IDE with extensions

### Required VS Code Extensions
```json
{
  "recommendations": [
    "esbenp.prettier-vscode",
    "dbaeumer.vscode-eslint",
    "bradlc.vscode-tailwindcss",
    "ms-vscode.vscode-typescript-next",
    "formulahendry.auto-rename-tag",
    "christian-kohler.path-intellisense"
  ]
}
```

### Initial Setup
```bash
# Clone the repository
git clone <repository-url>
cd ScorecardTrakker-Frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Run linting
npm run lint

# Build for production
npm run build
```

### Environment Configuration
Create `.env.local` file for local development:
```env
VITE_API_BASE_URL=http://localhost:96/api
VITE_APP_NAME=ScorecardTrakker
VITE_APP_VERSION=1.0.0
```

## Project Structure

### Directory Organization
```
src/
├── components/          # React components
│   ├── Layout.jsx      # Main application layout
│   ├── MainDrawer.jsx  # Navigation drawer
│   ├── SignIn.jsx      # Authentication component
│   ├── auth/           # Authentication related components
│   ├── employees/      # Employee management components
│   ├── job-roles/      # Job role components
│   ├── operations/     # Routines, workloads, etc.
│   ├── settings/       # Settings and configuration
│   └── common/         # Shared/reusable components
├── hooks/              # Custom React hooks
│   ├── UseAuth.jsx     # Authentication hook
│   ├── UseApi.jsx      # API integration hook
│   └── UseForm.jsx     # Form handling hook
├── utils/              # Utility functions
│   ├── AxiosInstance.jsx # API configuration
│   ├── constants.js    # Application constants
│   ├── helpers.js      # Helper functions
│   └── validators.js   # Validation functions
├── assets/             # Static assets
│   ├── images/         # Image files
│   ├── icons/          # Icon files
│   └── styles/         # Global styles
├── context/            # React context providers
├── services/           # API service functions
└── types/              # TypeScript type definitions
```

### File Naming Conventions
- **Components**: PascalCase (e.g., `EmployeeList.jsx`)
- **Hooks**: camelCase with "use" prefix (e.g., `useAuth.jsx`)
- **Utilities**: camelCase (e.g., `apiHelpers.js`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `API_ENDPOINTS.js`)

## Component Architecture

### Component Structure
```jsx
import React, { useState, useEffect } from 'react';
import { Box, Typography, Button } from '@mui/material';
import PropTypes from 'prop-types';

const ComponentName = ({ prop1, prop2, onAction }) => {
  // State declarations
  const [state, setState] = useState(initialValue);

  // Effects
  useEffect(() => {
    // Side effects
  }, [dependencies]);

  // Event handlers
  const handleAction = () => {
    // Handler logic
  };

  // Render
  return (
    <Box>
      <Typography>{prop1}</Typography>
      <Button onClick={handleAction}>{prop2}</Button>
    </Box>
  );
};

// PropTypes
ComponentName.propTypes = {
  prop1: PropTypes.string.isRequired,
  prop2: PropTypes.string,
  onAction: PropTypes.func.isRequired,
};

ComponentName.defaultProps = {
  prop2: 'Default Value',
};

export default ComponentName;
```

### Component Categories

#### Layout Components
- **Layout.jsx**: Main application wrapper
- **MainDrawer.jsx**: Navigation sidebar
- **AppBar.jsx**: Top navigation bar

#### Feature Components
- **EmployeeList.jsx**: Employee listing
- **EmployeeForm.jsx**: Employee creation/editing
- **JobRoleManager.jsx**: Job role management

#### Common Components
- **LoadingSpinner.jsx**: Loading indicator
- **ErrorBoundary.jsx**: Error handling
- **ConfirmDialog.jsx**: Confirmation dialogs

### Component Best Practices

#### Props Management
```jsx
// Good: Destructure props
const EmployeeCard = ({ employee, onEdit, onDelete }) => {
  return (
    <Card>
      <CardContent>
        <Typography>{employee.name}</Typography>
        <Button onClick={() => onEdit(employee.id)}>Edit</Button>
      </CardContent>
    </Card>
  );
};

// Bad: Access props directly
const EmployeeCard = (props) => {
  return (
    <Card>
      <CardContent>
        <Typography>{props.employee.name}</Typography>
        <Button onClick={() => props.onEdit(props.employee.id)}>Edit</Button>
      </CardContent>
    </Card>
  );
};
```

#### State Management
```jsx
// Good: Use appropriate state hooks
const EmployeeForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    department: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <form>
      <TextField
        value={formData.name}
        onChange={(e) => handleChange('name', e.target.value)}
        error={!!errors.name}
        helperText={errors.name}
      />
    </form>
  );
};
```

## State Management

### Local State
Use React's built-in state management for component-specific state:
```jsx
const [localState, setLocalState] = useState(initialValue);
```

### Context API
For global state that needs to be shared across components:

#### Auth Context
```jsx
// src/context/AuthContext.jsx
import { createContext, useContext, useState } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState(null);

  const login = (token, user) => {
    setAuth({ token, user });
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  };

  const logout = () => {
    setAuth(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
```

### Custom Hooks
Create custom hooks for reusable state logic:

#### API Hook
```jsx
// src/hooks/useApi.jsx
import { useState, useEffect } from 'react';
import { AxiosInstance } from '../utils/AxiosInstance';

export const useApi = (endpoint, options = {}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const axios = AxiosInstance();

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(endpoint, options);
      setData(response.data);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [endpoint]);

  return { data, loading, error, refetch: fetchData };
};
```

## API Integration

### Axios Configuration
```jsx
// src/utils/AxiosInstance.jsx
import axios from 'axios';

const AxiosInstance = () => {
  const instance = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:96/api',
    headers: {
      'Content-Type': 'application/json',
    },
    timeout: 10000,
  });

  // Request interceptor
  instance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  // Response interceptor
  instance.interceptors.response.use(
    (response) => {
      if (response.headers['access-token']) {
        localStorage.setItem('token', response.headers['access-token']);
      }
      return response;
    },
    (error) => {
      if (error.response?.status === 401) {
        localStorage.removeItem('token');
        window.location.href = '/signin';
      }
      return Promise.reject(error);
    }
  );

  return instance;
};

export { AxiosInstance };
```

### API Service Functions
```jsx
// src/services/employeeService.js
import { AxiosInstance } from '../utils/AxiosInstance';

const axios = AxiosInstance();

export const employeeService = {
  // Get all employees
  getAll: async (params = {}) => {
    const response = await axios.get('/employees.json', { params });
    return response.data;
  },

  // Get employee by ID
  getById: async (id) => {
    const response = await axios.get(`/employees/${id}.json`);
    return response.data;
  },

  // Create employee
  create: async (employeeData) => {
    const response = await axios.post('/employees.json', { employee: employeeData });
    return response.data;
  },

  // Update employee
  update: async (id, employeeData) => {
    const response = await axios.put(`/employees/${id}.json`, { employee: employeeData });
    return response.data;
  },

  // Delete employee
  delete: async (id) => {
    const response = await axios.delete(`/employees/${id}.json`);
    return response.data;
  },

  // Get employee movements
  getMovements: async (id) => {
    const response = await axios.get(`/employees/${id}/movements.json`);
    return response.data;
  },
};
```

### Error Handling
```jsx
// src/utils/errorHandler.js
export const handleApiError = (error) => {
  if (error.response) {
    // Server responded with error status
    const { status, data } = error.response;
    
    switch (status) {
      case 400:
        return `Bad Request: ${data.message || 'Invalid data provided'}`;
      case 401:
        return 'Unauthorized: Please log in again';
      case 403:
        return 'Forbidden: You do not have permission to perform this action';
      case 404:
        return 'Not Found: The requested resource was not found';
      case 422:
        return `Validation Error: ${data.message || 'Please check your input'}`;
      case 500:
        return 'Server Error: Please try again later';
      default:
        return `Error ${status}: ${data.message || 'An unexpected error occurred'}`;
    }
  } else if (error.request) {
    // Network error
    return 'Network Error: Please check your internet connection';
  } else {
    // Other error
    return error.message || 'An unexpected error occurred';
  }
};
```

## Routing & Navigation

### Route Configuration
```jsx
// src/components/Layout.jsx
import { Routes, Route, Navigate } from 'react-router-dom';

const Layout = () => {
  return (
    <Box sx={{ display: 'flex' }}>
      <MainDrawer />
      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          
          {/* Employee Management Routes */}
          <Route path="/employee-management/employees" element={<Employees />} />
          <Route path="/employees/add-employee" element={<AddEmployee />} />
          <Route path="/employees/edit/:employee_unique_id" element={<EditEmployee />} />
          <Route path="/employees/view/:employee_unique_id" element={<ViewEmployee />} />
          
          {/* Job Roles Routes */}
          <Route path="/job-roles" element={<JobRoles />} />
          <Route path="/job-roles/add" element={<AddJobRole />} />
          <Route path="/job-roles/edit/:job_role_unique_id" element={<EditJobRole />} />
          
          {/* Settings Routes */}
          <Route path="/settings/*" element={<SettingsRoutes />} />
          
          {/* Catch all route */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Box>
    </Box>
  );
};
```

### Protected Routes
```jsx
// src/components/RequireAuth.jsx
import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../hooks/UseAuth';

const RequireAuth = ({ redirectPath = '/signin' }) => {
  const { auth } = useAuth();

  if (!auth) {
    return <Navigate to={redirectPath} replace />;
  }

  return <Outlet />;
};

export default RequireAuth;
```

### Navigation Hooks
```jsx
// src/hooks/useNavigation.jsx
import { useNavigate, useLocation } from 'react-router-dom';

export const useNavigation = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const goTo = (path) => {
    navigate(path);
  };

  const goBack = () => {
    navigate(-1);
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  return { goTo, goBack, isActive, currentPath: location.pathname };
};
```

## Styling & Theming

### Material-UI Theme Configuration
```jsx
// src/theme.jsx
import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#673ab7',
      light: '#9a67ea',
      dark: '#320b86',
    },
    secondary: {
      main: '#ff9800',
      light: '#ffc947',
      dark: '#c66900',
    },
    background: {
      default: '#f5f5f5',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontSize: '2.5rem',
      fontWeight: 500,
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 500,
    },
    h3: {
      fontSize: '1.75rem',
      fontWeight: 500,
    },
    h4: {
      fontSize: '1.5rem',
      fontWeight: 500,
    },
    h5: {
      fontSize: '1.25rem',
      fontWeight: 500,
    },
    h6: {
      fontSize: '1rem',
      fontWeight: 500,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        },
      },
    },
  },
});

export default theme;
```

### Custom Styling
```jsx
// src/components/styled/CommonStyles.jsx
import { styled } from '@mui/material/styles';
import { Box, Paper, Button } from '@mui/material';

export const FlexBox = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
}));

export const StyledCard = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(3),
  borderRadius: theme.spacing(2),
  boxShadow: theme.shadows[2],
}));

export const ActionButton = styled(Button)(({ theme }) => ({
  marginLeft: theme.spacing(1),
  '&:first-of-type': {
    marginLeft: 0,
  },
}));
```

### Responsive Design
```jsx
// src/hooks/useResponsive.jsx
import { useMediaQuery, useTheme } from '@mui/material';

export const useResponsive = () => {
  const theme = useTheme();
  
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  
  return { isMobile, isTablet, isDesktop };
};
```

## Testing

### Testing Setup
```bash
# Install testing dependencies
npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event vitest jsdom
```

### Test Configuration
```javascript
// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
  },
});
```

### Component Testing
```jsx
// src/components/__tests__/EmployeeCard.test.jsx
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import theme from '../../theme';
import EmployeeCard from '../EmployeeCard';

const renderWithTheme = (component) => {
  return render(
    <ThemeProvider theme={theme}>
      {component}
    </ThemeProvider>
  );
};

describe('EmployeeCard', () => {
  const mockEmployee = {
    id: 1,
    name: 'John Doe',
    email: 'john.doe@company.com',
    department: 'Engineering',
  };

  const mockOnEdit = jest.fn();
  const mockOnDelete = jest.fn();

  it('renders employee information correctly', () => {
    renderWithTheme(
      <EmployeeCard
        employee={mockEmployee}
        onEdit={mockOnEdit}
        onDelete={mockOnDelete}
      />
    );

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('john.doe@company.com')).toBeInTheDocument();
    expect(screen.getByText('Engineering')).toBeInTheDocument();
  });

  it('calls onEdit when edit button is clicked', () => {
    renderWithTheme(
      <EmployeeCard
        employee={mockEmployee}
        onEdit={mockOnEdit}
        onDelete={mockOnDelete}
      />
    );

    fireEvent.click(screen.getByText('Edit'));
    expect(mockOnEdit).toHaveBeenCalledWith(1);
  });
});
```

### API Testing
```jsx
// src/services/__tests__/employeeService.test.js
import { employeeService } from '../employeeService';
import { AxiosInstance } from '../../utils/AxiosInstance';

jest.mock('../../utils/AxiosInstance');

describe('employeeService', () => {
  const mockAxios = {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(() => {
    AxiosInstance.mockReturnValue(mockAxios);
  });

  it('fetches all employees successfully', async () => {
    const mockResponse = {
      data: {
        employees: [
          { id: 1, name: 'John Doe' },
          { id: 2, name: 'Jane Smith' },
        ],
      },
    };

    mockAxios.get.mockResolvedValue(mockResponse);

    const result = await employeeService.getAll();

    expect(mockAxios.get).toHaveBeenCalledWith('/employees.json', { params: {} });
    expect(result).toEqual(mockResponse.data);
  });
});
```

## Deployment

### Production Build
```bash
# Create production build
npm run build

# Preview production build
npm run preview
```

### Docker Deployment
```dockerfile
# .docker/Dockerfile.prod
FROM node:20-alpine as builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Environment Variables
```env
# Production environment variables
VITE_API_BASE_URL=https://api.scorecardtrakker.com
VITE_APP_NAME=ScorecardTrakker
VITE_APP_VERSION=1.0.0
NODE_ENV=production
```

### CI/CD Pipeline
```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '20'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Run tests
      run: npm test
    
    - name: Build application
      run: npm run build
      env:
        VITE_API_BASE_URL: ${{ secrets.API_BASE_URL }}
    
    - name: Deploy to server
      run: |
        # Deployment commands here
```

## Code Standards

### ESLint Configuration
```javascript
// eslint.config.js
import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';

export default [
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      'no-unused-vars': 'warn',
      'no-console': 'warn',
    },
  },
];
```

### Prettier Configuration
```json
// .prettierrc
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 80,
  "tabWidth": 2,
  "useTabs": false
}
```

### Git Hooks
```json
// package.json
{
  "scripts": {
    "prepare": "husky install"
  },
  "devDependencies": {
    "husky": "^8.0.0",
    "lint-staged": "^13.0.0"
  },
  "lint-staged": {
    "*.{js,jsx}": [
      "eslint --fix",
      "prettier --write"
    ]
  }
}
```

### Code Review Checklist
- [ ] Code follows project structure and naming conventions
- [ ] Components are properly structured with PropTypes
- [ ] Error handling is implemented
- [ ] Loading states are handled
- [ ] Responsive design is considered
- [ ] Tests are written and passing
- [ ] Documentation is updated
- [ ] No console.log statements in production code
- [ ] Performance considerations are addressed

---

*This developer guide provides comprehensive information for contributing to the Scorecard Trakker project. For additional questions or clarifications, please contact the development team.* 