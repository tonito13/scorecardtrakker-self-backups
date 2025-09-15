@echo off
echo 🚀 Starting Scorecard Trakker Development Environment with Hot Reload...

REM Stop any existing containers
echo 🛑 Stopping existing containers...
docker-compose -f docker-compose-development.yml down

REM Build and start the development environment
echo 🔨 Building and starting development containers...
docker-compose -f docker-compose-development.yml up --build -d

REM Wait for containers to be ready
echo ⏳ Waiting for containers to be ready...
timeout /t 5 /nobreak >nul

REM Show container status
echo 📊 Container status:
docker-compose -f docker-compose-development.yml ps

echo.
echo ✅ Development environment started!
echo 🌐 Frontend: http://localhost:5001
echo 🔧 Backend: http://localhost:97
echo.
echo 📝 Hot reload is enabled - changes to your code will automatically refresh the browser!
echo.
echo To stop the environment, run: docker-compose -f docker-compose-development.yml down
echo To view logs, run: docker-compose -f docker-compose-development.yml logs -f
pause
