# Workmatica Frontend Template

## Quick Start

### 1. Run Frontend
```bash
# inside project directory run
docker compose --env-file .env.development -f docker-compose-development.yml up --build -d
```

### 2. Access Frontend
- **Development URL**: http://localhost:5001
- **API Base URL**: http://localhost:97/api

### 3. Stop Frontend
```bash
docker compose --env-file .env.development -f docker-compose-development.yml down -v --remove-orphans
```

## Docker Development Guide

### Step-by-Step Docker Development Process

Follow these steps to build and run the Workmatica Frontend development environment using Docker:

#### 1. Build and Run with Environment File

Use the following command to build and start the container using your `.env.development` file:

```bash
docker compose --env-file .env.development -f docker-compose-development.yml up --build
```

#### 2. Run in Detached Mode (Optional)

To keep the container running even after closing the terminal, run it in detached mode:

```bash
docker compose --env-file .env.development -f docker-compose-development.yml up -d --build
```

#### 3. Stop and Remove Containers, Volumes, and Orphans

To cleanly shut down and remove all containers, volumes, and orphan containers:

```bash
docker compose --env-file .env.development -f docker-compose-development.yml down -v --remove-orphans
```

#### 4. Changing the VITE_PORT

To change the development server port:

- Open `.env.development`
- Update the value of `VITE_PORT`, for example:

```
VITE_PORT=5001
```

- Then rerun the docker compose command.

Make sure to update the port mapping in your browser (e.g., http://localhost:5001).

#### 5. Current Configuration

- **Service Name**: `scorecardtrakker-frontend`
- **Network**: `workmatica_network`
- **Default Port**: `5001`
- **API Base URL**: `http://localhost:97/api`
- **Environment**: Development mode with hot reloading

## System Architecture

### Frontend Stack
- **React 19**: Modern React with latest features
- **Vite**: Fast build tool and development server
- **Material-UI (MUI)**: Professional UI component library
- **React Router DOM**: Client-side routing
- **Axios**: HTTP client for API communication

### Key Dependencies
```json
{
  "@mui/material": "^7.0.2",
  "@mui/icons-material": "^7.0.2",
  "react-router-dom": "^7.5.3",
  "axios": "^1.9.0",
  "jspdf": "^3.0.1",
  "html2canvas": "^1.4.1"
}
```

### Project Structure
```
src/
├── components/          # React components
│   ├── Layout.jsx      # Main application layout
│   ├── MainDrawer.jsx  # Navigation drawer
│   ├── SignIn.jsx      # Authentication component
│   └── ...            # Feature-specific components
├── hooks/              # Custom React hooks
│   └── UseAuth.jsx     # Authentication hook
├── utils/              # Utility functions
│   └── AxiosInstance.jsx # API configuration
├── assets/             # Static assets
├── App.jsx             # Main application component
└── main.jsx            # Application entry point
```

## Environment Configuration

### Development Environment (.env.development)
```
VITE_API_BASE_URL=http://localhost:97/api
VITE_FILE_BASE_URL=http://localhost:97/
VITE_APP_NAME=WORKMATICA_PROJECT_TEMPLATE
VITE_APP_VERSION=1.0.0
VITE_APP_ENV=development
VITE_DEBUG=true
VITE_SEO_BLOCKING_ENABLED=true
VITE_SEO_BLOCKING_LEVEL=basic
VITE_PORT=5001
```

### Production Environment (.env.production)
```
VITE_API_BASE_URL=/api
VITE_FILE_BASE_URL=https://workmatica_template.conzuma.com/
VITE_APP_NAME=WORKMATICA_PROJECT_TEMPLATE
VITE_APP_VERSION=1.0.0
VITE_APP_ENV=production
VITE_DEBUG=false
VITE_SEO_BLOCKING_ENABLED=true
VITE_SEO_BLOCKING_LEVEL=strict
```

## API Integration

### Authentication
The system uses token-based authentication with the following flow:

1. **Login Request**
   ```javascript
   POST /users/login.json
   Content-Type: application/x-www-form-urlencoded
   
   username=user&password=pass
   ```

2. **Response**
   ```json
   {
     "token": "jwt_token_here",
     "user": {
       "id": 1,
       "username": "user",
       "role": "admin"
     }
   }
   ```

3. **Token Usage**
   - Stored in localStorage
   - Automatically included in API requests
   - Handled by Axios interceptors

### API Configuration
- **Base URL**: `http://localhost:97/api` (development)
- **Authentication**: Bearer token in Authorization header
- **Content Type**: JSON for requests, FormData for file uploads

## Development

### Available Scripts
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

### Local Development (without Docker)
```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### Docker Development
```bash
# Build and run with Docker
docker compose --env-file .env.development -f docker-compose-development.yml up --build

# View logs in real-time
docker logs -f scorecardtrakker-frontend
```

## Deployment

### Production Build
```bash
npm run build
```

### Docker Production Deployment
```bash
# Build production image
docker compose -f docker-compose-production.yml up --build -d
```

### Environment Configuration
- Update API base URL for production
- Configure HTTPS certificates
- Set up reverse proxy if needed
- Configure environment variables

## Troubleshooting

### Common Issues

#### Docker Issues
- **Container not starting**: Check logs with `docker logs scorecardtrakker-frontend`
- **Port conflicts**: Change `VITE_PORT` in `.env.development`
- **Network issues**: Ensure `workmatica_network` exists

#### Development Server Issues
- **Port already in use**: Change port in `vite.config.js`
- **Module not found**: Run `npm install` to install dependencies
- **Hot reload not working**: Check file watchers and restart server

#### Authentication Issues
- **Login fails**: Verify API endpoint and credentials
- **Token expired**: Clear localStorage and re-login
- **Session lost**: Check browser storage and network connectivity

#### API Integration Issues
- **CORS errors**: Configure backend CORS settings
- **Network errors**: Verify API server status
- **Data not loading**: Check API response format

### Performance Optimization
- **Bundle size**: Use code splitting and lazy loading
- **API calls**: Implement caching and request optimization
- **Rendering**: Use React.memo and useMemo for expensive operations

### Browser Compatibility
- **Modern browsers**: Chrome, Firefox, Safari, Edge
- **Mobile browsers**: iOS Safari, Chrome Mobile
- **Minimum requirements**: ES2020 support

## File Structure
```
Workmatica-Frontend-Template/
├── src/
│   ├── components/
│   ├── hooks/
│   ├── utils/
│   ├── assets/
│   ├── App.jsx
│   └── main.jsx
├── .docker/
│   ├── Dockerfile.development
│   └── Dockerfile.production
├── docker-compose-development.yml
├── docker-compose-production.yml
├── .env.development
├── .env.production
├── package.json
└── vite.config.js
```

## Support

For technical support or feature requests:
- Check existing documentation
- Review code comments and inline documentation
- Contact development team
- Submit issue reports with detailed information

---

**Workmatica Frontend Template** - Modern React-based organizational management system.
