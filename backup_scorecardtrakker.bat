@echo off
echo ========================================
echo ScorecardTrakker Database Backup Script
echo ========================================
echo.

REM Set variables
set BACKUP_DIR=%~dp0backups
set TIMESTAMP=%date:~-4,4%%date:~-10,2%%date:~-7,2%_%time:~0,2%%time:~3,2%%time:~6,2%
set TIMESTAMP=%TIMESTAMP: =0%
set BACKUP_FILE=scorecardtrakker_backup_%TIMESTAMP%.sql
set CONTAINER_NAME=scorecardtrakker_postgres_database

echo Creating backup directory...
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

echo.
echo Checking if PostgreSQL container is running...
docker ps --filter "name=%CONTAINER_NAME%" --filter "status=running" --format "table {{.Names}}\t{{.Status}}" | findstr /C:"%CONTAINER_NAME%" >nul
if %errorlevel% neq 0 (
    echo ERROR: PostgreSQL container is not running!
    echo Please start the database first with: docker-compose up -d
    echo.
    pause
    exit /b 1
)

echo PostgreSQL container is running.
echo.

echo Creating database backup...
echo Backup file: %BACKUP_DIR%\%BACKUP_FILE%
echo.

REM Create the backup using pg_dump inside the container
docker exec %CONTAINER_NAME% pg_dump -U scorecardtrakker_user -d scorecardtrakker > "%BACKUP_DIR%\%BACKUP_FILE%"

if %errorlevel% equ 0 (
    echo.
    echo ✅ Database backup completed successfully!
    echo 📁 Backup location: %BACKUP_DIR%\%BACKUP_FILE%
    echo.
    
    REM Get file size
    for %%A in ("%BACKUP_DIR%\%BACKUP_FILE%") do set size=%%~zA
    set /a sizeMB=%size%/1024/1024
    echo 📊 Backup size: %sizeMB% MB
    
    echo.
    echo 💡 To restore this backup later, use:
    echo    docker exec -i %CONTAINER_NAME% psql -U scorecardtrakker_user -d scorecardtrakker < "%BACKUP_DIR%\%BACKUP_FILE%"
    echo.
) else (
    echo.
    echo ❌ ERROR: Database backup failed!
    echo Please check the error messages above.
    echo.
)

echo ========================================
echo Backup process completed.
echo ========================================
echo.
pause
