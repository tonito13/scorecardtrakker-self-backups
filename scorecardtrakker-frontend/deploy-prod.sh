#!/bin/bash

BRANCH_NAME="main"
PROJECT_DIR="/home/ec2-user/ScorecardTrakker-Frontend"
DOCKER_COMPOSE="docker-compose -f docker-compose-production.yml"
BACKUP_DIR="/tmp/scorecardtrakker-frontend-backup"
LOG_FILE="$HOME/scorecardtrakker-deploy.log"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging function
log() {
    echo -e "${BLUE}[$(date '+%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}❌ ERROR:${NC} $1" | tee -a "$LOG_FILE"
    exit 1
}

success() {
    echo -e "${GREEN}✅ SUCCESS:${NC} $1" | tee -a "$LOG_FILE"
}

warning() {
    echo -e "${YELLOW}⚠️ WARNING:${NC} $1" | tee -a "$LOG_FILE"
}

# Rollback function
rollback() {
    warning "Rolling back to previous version..."
    if [ -f "$BACKUP_DIR/docker-compose-production.yml" ]; then
        cp "$BACKUP_DIR/docker-compose-production.yml" ./
        $DOCKER_COMPOSE up -d
        success "Rollback completed"
    else
        error "No backup found for rollback"
    fi
}

# Cleanup function
cleanup() {
    log "Cleaning up temporary files..."
    rm -rf "$BACKUP_DIR"
}

# Trap for cleanup on exit
trap cleanup EXIT

log "🚀 Starting production deployment from '$BRANCH_NAME'..."

# Check if we're in the correct directory
cd "$PROJECT_DIR" || error "Cannot change to project directory: $PROJECT_DIR"

# Check for required files
log "🔍 Checking required files..."
[ ! -f ".env.production" ] && error "Missing .env.production file"
[ ! -f "docker-compose-production.yml" ] && error "Missing docker-compose-production.yml file"
[ ! -f "package.json" ] && error "Missing package.json file"
success "All required files present"

# Validate environment variables
log "🔧 Validating environment variables..."
required_vars=("VITE_API_BASE_URL" "VITE_FILE_BASE_URL" "VITE_APP_NAME" "VITE_APP_VERSION")
for var in "${required_vars[@]}"; do
    if ! grep -q "^$var=" .env.production; then
        error "Missing required environment variable: $var in .env.production"
    fi
done
success "All required environment variables present"

# Check Git status
log "📋 Checking Git status..."
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
if ! git diff --quiet || ! git diff --cached --quiet; then
    error "You have uncommitted changes on '$CURRENT_BRANCH'. Please commit or stash changes."
fi

# Switch to main branch and pull latest
log "🔄 Switching to '$BRANCH_NAME' and pulling latest..."
git checkout "$BRANCH_NAME" || error "Failed to checkout $BRANCH_NAME"
git pull origin "$BRANCH_NAME" || error "Failed to pull latest changes"

# Create backup
log "💾 Creating backup..."
mkdir -p "$BACKUP_DIR"
cp docker-compose-production.yml "$BACKUP_DIR/" 2>/dev/null || true
cp .env.production "$BACKUP_DIR/" 2>/dev/null || true

# Check if rebuild is needed
log "🔍 Checking if rebuild is needed..."
CHANGED_FILES=$(git diff --name-only HEAD@{1} | grep -E '^(src/|public/|package\.json|vite\.config\.js|\.docker/|docker-compose.*\.yml|\.env\.production)')

if [ -n "$CHANGED_FILES" ]; then
    log "🚧 Rebuilding due to changes in:"
    echo "$CHANGED_FILES"

    # Stop current containers
    log "⏹️ Stopping current containers..."
    $DOCKER_COMPOSE down || warning "Failed to stop containers gracefully"

    # Test build first
    log "🧪 Testing production build..."
    if ! $DOCKER_COMPOSE build --no-cache; then
        error "Build failed! Check the logs above."
    fi
    success "Build completed successfully"

    # Start new containers
    log "🚀 Starting new containers..."
    if ! $DOCKER_COMPOSE up -d; then
        error "Failed to start containers. Attempting rollback..."
        rollback
    fi

    # Health check
    log "🏥 Performing health check..."
    sleep 10

    if ! curl -f http://localhost:5173 >/dev/null 2>&1; then
        error "Health check failed! Application not responding. Attempting rollback..."
        rollback
    fi

    success "Health check passed"
    success "Frontend container rebuilt and deployed!"

    # Show container status
    log "📊 Container status:"
    $DOCKER_COMPOSE ps

else
    log "✅ No rebuild required — everything is up to date."
fi

# Final checks
log "🔍 Final deployment verification..."
if $DOCKER_COMPOSE ps | grep -q "Up"; then
    success "🎉 Deployment from '$BRANCH_NAME' completed successfully!"
    log "📍 Application is available at: http://localhost:5173"
else
    error "🚨 Deployment verification failed - containers not running properly"
fi

# Show deployment summary
log "📋 Deployment Summary:"
log "   Branch: $BRANCH_NAME"
log "   Commit: $(git rev-parse --short HEAD)"
log "   Timestamp: $(date)"
log "   Environment: Production"
log "   Status: Success"
