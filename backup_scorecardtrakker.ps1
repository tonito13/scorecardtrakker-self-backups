# ScorecardTrakker Database Backup Script
# PowerShell version for better Windows compatibility

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "ScorecardTrakker Database Backup Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Set variables
$BackupDir = Join-Path $PSScriptRoot "backups"
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupFile = "scorecardtrakker_backup_$Timestamp.sql"
$ContainerName = "scorecardtrakker_postgres_database"

# Create backup directory
Write-Host "Creating backup directory..." -ForegroundColor Yellow
if (!(Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
}

Write-Host ""
Write-Host "Checking if PostgreSQL container is running..." -ForegroundColor Yellow

# Check if container is running
$ContainerStatus = docker ps --filter "name=$ContainerName" --filter "status=running" --format "{{.Names}}" 2>$null
if ($ContainerStatus -ne $ContainerName) {
    Write-Host "ERROR: PostgreSQL container is not running!" -ForegroundColor Red
    Write-Host "Please start the database first with: docker-compose up -d" -ForegroundColor Yellow
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "PostgreSQL container is running." -ForegroundColor Green
Write-Host ""

Write-Host "Creating database backup..." -ForegroundColor Yellow
Write-Host "Backup file: $BackupDir\$BackupFile" -ForegroundColor Cyan
Write-Host ""

try {
    # Create the backup using pg_dump inside the container
    $BackupPath = Join-Path $BackupDir $BackupFile
    docker exec $ContainerName pg_dump -U scorecardtrakker_user -d scorecardtrakker | Out-File -FilePath $BackupPath -Encoding UTF8
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✅ Database backup completed successfully!" -ForegroundColor Green
        Write-Host "📁 Backup location: $BackupPath" -ForegroundColor Cyan
        Write-Host ""
        
        # Get file size
        $FileSize = (Get-Item $BackupPath).Length
        $SizeMB = [math]::Round($FileSize / 1MB, 2)
        Write-Host "📊 Backup size: $SizeMB MB" -ForegroundColor Cyan
        
        Write-Host ""
        Write-Host "💡 To restore this backup later, use:" -ForegroundColor Yellow
        Write-Host "   Get-Content '$BackupPath' | docker exec -i $ContainerName psql -U scorecardtrakker_user -d scorecardtrakker" -ForegroundColor Gray
        Write-Host ""
    } else {
        throw "pg_dump command failed with exit code $LASTEXITCODE"
    }
} catch {
    Write-Host ""
    Write-Host "❌ ERROR: Database backup failed!" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Backup process completed." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Read-Host "Press Enter to exit"
