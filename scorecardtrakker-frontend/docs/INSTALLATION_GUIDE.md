# Scorecard Trakker Installation Guide

## Table of Contents
1. [System Requirements](#system-requirements)
2. [Prerequisites](#prerequisites)
3. [Installation Methods](#installation-methods)
4. [Configuration](#configuration)
5. [Verification](#verification)
6. [Troubleshooting](#troubleshooting)

## System Requirements

### Minimum Requirements
- **Operating System**: Windows 10/11, macOS 10.15+, or Linux (Ubuntu 18.04+)
- **Node.js**: Version 20.0.0 or higher
- **npm**: Version 8.0.0 or higher
- **RAM**: 4GB minimum, 8GB recommended
- **Storage**: 2GB available disk space
- **Browser**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+

### Recommended Requirements
- **Operating System**: Latest stable version
- **Node.js**: Version 20.18.0 or higher
- **npm**: Version 9.0.0 or higher
- **RAM**: 16GB or higher
- **Storage**: 5GB available disk space
- **Browser**: Latest version of Chrome or Firefox

### Development Environment
- **IDE**: Visual Studio Code (recommended)
- **Git**: Version 2.30.0 or higher
- **Docker**: Version 20.10.0 or higher (optional)

## Prerequisites

### Node.js Installation

#### Windows
1. Download Node.js from [nodejs.org](https://nodejs.org/)
2. Run the installer and follow the setup wizard
3. Verify installation:
   ```bash
   node --version
   npm --version
   ```

#### macOS
Using Homebrew:
```bash
# Install Homebrew (if not installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js
brew install node

# Verify installation
node --version
npm --version
```

#### Linux (Ubuntu/Debian)
```bash
# Update package list
sudo apt update

# Install Node.js and npm
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version
npm --version
```

### Git Installation

#### Windows
1. Download Git from [git-scm.com](https://git-scm.com/)
2. Run the installer with default settings
3. Verify installation:
   ```bash
   git --version
   ```

#### macOS
```bash
# Install using Homebrew
brew install git

# Verify installation
git --version
```

#### Linux
```bash
# Install Git
sudo apt update
sudo apt install git

# Verify installation
git --version
```

### Docker Installation (Optional)

#### Windows
1. Download Docker Desktop from [docker.com](https://docker.com/)
2. Install and start Docker Desktop
3. Verify installation:
   ```bash
   docker --version
   docker-compose --version
   ```

#### macOS
```bash
# Install using Homebrew
brew install --cask docker

# Start Docker Desktop
open /Applications/Docker.app

# Verify installation
docker --version
docker-compose --version
```

#### Linux
```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add user to docker group
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installation
docker --version
docker-compose --version
```

## Installation Methods

### Method 1: Local Development Installation

#### Step 1: Clone the Repository
```bash
# Clone the repository
git clone https://github.com/your-org/ScorecardTrakker-Frontend.git

# Navigate to project directory
cd ScorecardTrakker-Frontend
```

#### Step 2: Install Dependencies
```bash
# Install all dependencies
npm install

# Verify installation
npm list --depth=0
```

#### Step 3: Environment Configuration
```bash
# Create environment file
cp .env.example .env.local

# Edit environment variables
nano .env.local
```

Environment variables to configure:
```env
# API Configuration
VITE_API_BASE_URL=http://localhost:96/api

# Application Configuration
VITE_APP_NAME=ScorecardTrakker
VITE_APP_VERSION=1.0.0

# Development Configuration
NODE_ENV=development
VITE_DEBUG=true
```

#### Step 4: Start Development Server
```bash
# Start development server
npm run dev

# The application will be available at http://localhost:5173
```

### Method 2: Docker Installation

#### Step 1: Clone Repository
```bash
git clone https://github.com/your-org/ScorecardTrakker-Frontend.git
cd ScorecardTrakker-Frontend
```

#### Step 2: Build and Run with Docker Compose
```bash
# Build and start containers
docker-compose up --build

# Run in background
docker-compose up -d --build
```

#### Step 3: Access Application
- Navigate to `http://localhost:5174`
- The application will be running in a Docker container

### Method 3: Production Installation

#### Step 1: Build Production Version
```bash
# Clone repository
git clone https://github.com/your-org/ScorecardTrakker-Frontend.git
cd ScorecardTrakker-Frontend

# Install dependencies
npm install

# Build for production
npm run build
```

#### Step 2: Deploy to Web Server
```bash
# Copy build files to web server directory
cp -r dist/* /var/www/html/

# Set proper permissions
sudo chown -R www-data:www-data /var/www/html/
sudo chmod -R 755 /var/www/html/
```

#### Step 3: Configure Web Server

**Apache Configuration:**
```apache
# /etc/apache2/sites-available/scorecardtrakker.conf
<VirtualHost *:80>
    ServerName scorecardtrakker.yourdomain.com
    DocumentRoot /var/www/html
    
    <Directory /var/www/html>
        AllowOverride All
        Require all granted
    </Directory>
    
    ErrorLog ${APACHE_LOG_DIR}/scorecardtrakker_error.log
    CustomLog ${APACHE_LOG_DIR}/scorecardtrakker_access.log combined
</VirtualHost>
```

**Nginx Configuration:**
```nginx
# /etc/nginx/sites-available/scorecardtrakker
server {
    listen 80;
    server_name scorecardtrakker.yourdomain.com;
    root /var/www/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:96;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Configuration

### API Configuration

#### Development Environment
```javascript
// src/utils/AxiosInstance.jsx
const AxiosInstance = () => {
  const instance = axios.create({
    baseURL: 'http://localhost:96/api', // Development API
    headers: {
      'Content-Type': 'application/json',
    },
    timeout: 10000,
  });
  // ... rest of configuration
};
```

#### Production Environment
```javascript
// src/utils/AxiosInstance.jsx
const AxiosInstance = () => {
  const instance = axios.create({
    baseURL: process.env.VITE_API_BASE_URL || 'https://api.scorecardtrakker.com',
    headers: {
      'Content-Type': 'application/json',
    },
    timeout: 30000,
  });
  // ... rest of configuration
};
```

### Environment Variables

#### Development (.env.local)
```env
VITE_API_BASE_URL=http://localhost:96/api
VITE_APP_NAME=OrgTrakker Dev
VITE_APP_VERSION=1.0.0
NODE_ENV=development
VITE_DEBUG=true
```

#### Production (.env.production)
```env
VITE_API_BASE_URL=https://api.scorecardtrakker.com
VITE_APP_NAME=ScorecardTrakker
VITE_APP_VERSION=1.0.0
NODE_ENV=production
VITE_DEBUG=false
```

### Docker Configuration

#### Development Docker Compose
```yaml
# docker-compose.yml
version: "3.8"

services:
  scorecardtrakker-frontend:
    build:
      context: .
      dockerfile: .docker/Dockerfile
    ports:
      - "5174:5174"
    volumes:
      - .:/app
      - /app/node_modules
    environment:
      - NODE_ENV=development
      - VITE_API_BASE_URL=http://localhost:96/api
    restart: unless-stopped
    command: ["npm", "run", "dev", "--", "--host", "--port", "5174"]
    networks:
      - td_network

networks:
  td_network:
    external: true
```

#### Production Docker Compose
```yaml
# docker-compose.prod.yml
version: "3.8"

services:
  scorecardtrakker-frontend:
    build:
      context: .
      dockerfile: .docker/Dockerfile.prod
    ports:
      - "80:80"
    environment:
      - NODE_ENV=production
      - VITE_API_BASE_URL=https://api.orgtrakker.com
    restart: unless-stopped
    networks:
      - td_network

networks:
  td_network:
    external: true
```

## Verification

### Development Installation Verification

#### Step 1: Check Application Status
```bash
# Check if development server is running
curl http://localhost:5173

# Expected response: HTML content of the application
```

#### Step 2: Verify API Connection
```bash
# Check API connectivity
curl http://localhost:96/api/health

# Expected response: API status information
```

#### Step 3: Browser Verification
1. Open browser and navigate to `http://localhost:5173`
2. Verify the login page loads correctly
3. Check browser console for any errors
4. Test responsive design on different screen sizes

### Docker Installation Verification

#### Step 1: Check Container Status
```bash
# Check running containers
docker ps

# Expected output: Container running on port 5174
```

#### Step 2: Check Container Logs
```bash
# View container logs
docker-compose logs scorecardtrakker-frontend

# Look for any error messages
```

#### Step 3: Test Application
```bash
# Test application accessibility
curl http://localhost:5174

# Expected response: HTML content
```

### Production Installation Verification

#### Step 1: Check Web Server Status
```bash
# Apache
sudo systemctl status apache2

# Nginx
sudo systemctl status nginx
```

#### Step 2: Test Application
```bash
# Test application accessibility
curl http://yourdomain.com

# Expected response: HTML content
```

#### Step 3: Check SSL Certificate (if applicable)
```bash
# Test SSL certificate
openssl s_client -connect yourdomain.com:443 -servername yourdomain.com
```

## Troubleshooting

### Common Installation Issues

#### Node.js Version Issues
**Problem**: "Node.js version not supported"
```bash
# Solution: Update Node.js
# Windows: Download from nodejs.org
# macOS: brew upgrade node
# Linux: curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
```

#### npm Installation Issues
**Problem**: "npm install fails"
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
rm -rf node_modules package-lock.json

# Reinstall dependencies
npm install
```

#### Port Already in Use
**Problem**: "Port 5173 is already in use"
```bash
# Find process using port
lsof -i :5173

# Kill process
kill -9 <PID>

# Or use different port
npm run dev -- --port 3000
```

#### Docker Issues
**Problem**: "Docker container fails to start"
```bash
# Check Docker status
docker system info

# Clean up Docker
docker system prune -a

# Rebuild container
docker-compose down
docker-compose up --build
```

### Development Issues

#### Hot Reload Not Working
**Problem**: Changes not reflected in browser
```bash
# Check file watchers
echo fs.inotify.max_user_watches=524288 | sudo tee -a /etc/sysctl.conf
sudo sysctl -p

# Restart development server
npm run dev
```

#### API Connection Issues
**Problem**: "Cannot connect to API"
```bash
# Check API server status
curl http://localhost:96/api/health

# Verify API configuration
cat src/utils/AxiosInstance.jsx

# Check network connectivity
ping localhost
```

#### Build Issues
**Problem**: "Build fails"
```bash
# Check for syntax errors
npm run lint

# Clear build cache
rm -rf dist

# Rebuild
npm run build
```

### Production Issues

#### Web Server Configuration
**Problem**: "404 errors on routes"
```bash
# Apache: Enable mod_rewrite
sudo a2enmod rewrite
sudo systemctl restart apache2

# Nginx: Check try_files directive
# Ensure all routes fallback to index.html
```

#### SSL Certificate Issues
**Problem**: "SSL certificate errors"
```bash
# Check certificate validity
openssl x509 -in /path/to/certificate.crt -text -noout

# Renew certificate if expired
# Contact certificate provider
```

#### Performance Issues
**Problem**: "Slow loading times"
```bash
# Enable gzip compression
# Apache: mod_deflate
# Nginx: gzip on

# Optimize images and assets
# Use CDN for static assets
```

### Log Analysis

#### Development Logs
```bash
# View development server logs
npm run dev

# Check browser console for errors
# Press F12 in browser
```

#### Docker Logs
```bash
# View container logs
docker-compose logs -f workmatica-orgtrakker-frontend

# View specific service logs
docker logs <container_id>
```

#### Production Logs
```bash
# Apache logs
sudo tail -f /var/log/apache2/orgtrakker_error.log

# Nginx logs
sudo tail -f /var/log/nginx/orgtrakker_error.log
```

### Support Resources

#### Documentation
- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)
- [Material-UI Documentation](https://mui.com/)

#### Community Support
- [GitHub Issues](https://github.com/your-org/ScorecardTrakker-Frontend/issues)
- [Stack Overflow](https://stackoverflow.com/)
- [React Community](https://reactjs.org/community/)

#### Contact Information
- **Technical Support**: support@scorecardtrakker.com
- **Development Team**: dev@scorecardtrakker.com
- **Documentation**: docs@scorecardtrakker.com

---

*This installation guide provides comprehensive instructions for setting up Scorecard Trakker in various environments. For additional support, please refer to the troubleshooting section or contact the support team.* 