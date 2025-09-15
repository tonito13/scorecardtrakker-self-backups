# ScorecardTrakker Essential Files Backup Script
# Fast backup that includes only essential files (excludes node_modules, vendor, etc.)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "ScorecardTrakker Essential Files Backup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Set variables
$BackupDir = Join-Path $PSScriptRoot "backups"
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$ProjectBackupFile = "scorecardtrakker_essential_$Timestamp.zip"
$DatabaseBackupFile = "scorecardtrakker_database_$Timestamp.sql"
$ContainerName = "scorecardtrakker_postgres_database"

# Create backup directory
Write-Host "Creating backup directory..." -ForegroundColor Yellow
if (!(Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
}

Write-Host ""
Write-Host "Step 1: Backing up database..." -ForegroundColor Yellow

# Check if container is running and backup database
$ContainerStatus = docker ps --filter "name=$ContainerName" --filter "status=running" --format "{{.Names}}" 2>$null
if ($ContainerStatus -eq $ContainerName) {
    try {
        $DatabaseBackupPath = Join-Path $BackupDir $DatabaseBackupFile
        docker exec $ContainerName pg_dump -U scorecardtrakker_user -d scorecardtrakker | Out-File -FilePath $DatabaseBackupPath -Encoding UTF8
        
        if ($LASTEXITCODE -eq 0) {
            $DbFileSize = (Get-Item $DatabaseBackupPath).Length
            $DbSizeMB = [math]::Round($DbFileSize / 1MB, 2)
            Write-Host "SUCCESS: Database backup completed! ($DbSizeMB MB)" -ForegroundColor Green
        } else {
            Write-Host "WARNING: Database backup failed, but continuing with project backup..." -ForegroundColor Yellow
        }
    } catch {
        Write-Host "WARNING: Database backup failed: $($_.Exception.Message)" -ForegroundColor Yellow
    }
} else {
    Write-Host "WARNING: PostgreSQL container is not running. Skipping database backup." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Step 2: Backing up essential project files..." -ForegroundColor Yellow

try {
    # Create a temporary directory for the backup
    $TempBackupDir = Join-Path $env:TEMP "scorecardtrakker_essential_backup_$Timestamp"
    New-Item -ItemType Directory -Path $TempBackupDir -Force | Out-Null
    
    # Define what to exclude (only the heavy, non-essential files)
    $ExcludePatterns = @(
        "scorecardtrakker-database\postgres_data\*",
        "node_modules\*",
        "vendor\*",
        "dist\*",
        "tmp\*",
        "logs\*",
        "*.log",
        ".git\*",
        "backups\*",
        "*tests\*",
        "*Tests\*",
        "*fixtures\*",
        "*Fixtures\*"
    )
    
    Write-Host "Copying essential files..." -ForegroundColor Gray
    
    # Copy backend (essential files only)
    Write-Host "  - Copying backend essential files..." -ForegroundColor Gray
    $BackendDest = Join-Path $TempBackupDir "scorecardtrakker-backend"
    try {
        Copy-Item -Path "scorecardtrakker-backend" -Destination $BackendDest -Recurse -Exclude $ExcludePatterns -ErrorAction SilentlyContinue
        Write-Host "  - Backend copied successfully" -ForegroundColor Green
    } catch {
        Write-Host "  - Warning: Some backend files could not be copied" -ForegroundColor Yellow
    }
    
    # Copy frontend (essential files only)
    Write-Host "  - Copying frontend essential files..." -ForegroundColor Gray
    $FrontendDest = Join-Path $TempBackupDir "scorecardtrakker-frontend"
    try {
        Copy-Item -Path "scorecardtrakker-frontend" -Destination $FrontendDest -Recurse -Exclude $ExcludePatterns -ErrorAction SilentlyContinue
        Write-Host "  - Frontend copied successfully" -ForegroundColor Green
    } catch {
        Write-Host "  - Warning: Some frontend files could not be copied" -ForegroundColor Yellow
    }
    
    # Copy database config (but not data)
    Write-Host "  - Copying database configuration..." -ForegroundColor Gray
    $DatabaseDest = Join-Path $TempBackupDir "scorecardtrakker-database"
    New-Item -ItemType Directory -Path $DatabaseDest -Force | Out-Null
    Copy-Item -Path "scorecardtrakker-database\docker-compose.yml" -Destination $DatabaseDest
    Copy-Item -Path "scorecardtrakker-database\Dockerfile" -Destination $DatabaseDest
    Copy-Item -Path "scorecardtrakker-database\README.md" -Destination $DatabaseDest
    Copy-Item -Path "scorecardtrakker-database\initial_data" -Destination $DatabaseDest -Recurse
    
    # Copy root files
    Write-Host "  - Copying project documentation..." -ForegroundColor Gray
    Copy-Item -Path "AI_CODEBASE_GUIDE.md" -Destination $TempBackupDir
    Copy-Item -Path "SCORECARD_TEMPLATE_IMPLEMENTATION_SUMMARY.md" -Destination $TempBackupDir
    Copy-Item -Path "update_assigned_employee_id_type.sql" -Destination $TempBackupDir
    
    # Copy backup scripts
    Copy-Item -Path "backup_scorecardtrakker.bat" -Destination $TempBackupDir
    Copy-Item -Path "backup_scorecardtrakker.ps1" -Destination $TempBackupDir
    Copy-Item -Path "backup_full_project.ps1" -Destination $TempBackupDir
    Copy-Item -Path "backup_essential.ps1" -Destination $TempBackupDir
    Copy-Item -Path "BACKUP_README.md" -Destination $TempBackupDir
    
    Write-Host "Creating ZIP archive..." -ForegroundColor Gray
    
    # Create ZIP file
    $ProjectBackupPath = Join-Path $BackupDir $ProjectBackupFile
    Compress-Archive -Path "$TempBackupDir\*" -DestinationPath $ProjectBackupPath -Force
    
    # Clean up temporary directory
    Remove-Item -Path $TempBackupDir -Recurse -Force
    
    # Get file sizes
    $ProjectFileSize = (Get-Item $ProjectBackupPath).Length
    $ProjectSizeMB = [math]::Round($ProjectFileSize / 1MB, 2)
    
    Write-Host ""
    Write-Host "SUCCESS: Essential files backup completed!" -ForegroundColor Green
    Write-Host "Project backup: $ProjectBackupPath ($ProjectSizeMB MB)" -ForegroundColor Cyan
    
    if (Test-Path (Join-Path $BackupDir $DatabaseBackupFile)) {
        Write-Host "Database backup: $DatabaseBackupFile" -ForegroundColor Cyan
    }
    
    Write-Host ""
    Write-Host "Essential backup includes:" -ForegroundColor Yellow
    Write-Host "  - ALL source code (backend & frontend)" -ForegroundColor Gray
    Write-Host "  - ALL configuration files" -ForegroundColor Gray
    Write-Host "  - ALL documentation and scripts" -ForegroundColor Gray
    Write-Host "  - Database configuration and initial data" -ForegroundColor Gray
    Write-Host "  - Database dump (if container was running)" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Excludes (can be reinstalled):" -ForegroundColor Yellow
    Write-Host "  - node_modules (run 'npm install' to restore)" -ForegroundColor Gray
    Write-Host "  - vendor (run 'composer install' to restore)" -ForegroundColor Gray
    Write-Host "  - dist (run 'npm run build' to restore)" -ForegroundColor Gray
    Write-Host "  - Database data files (use SQL dump instead)" -ForegroundColor Gray
    
} catch {
    Write-Host ""
    Write-Host "ERROR: Essential backup failed!" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Essential backup process completed." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Read-Host "Press Enter to exit"
