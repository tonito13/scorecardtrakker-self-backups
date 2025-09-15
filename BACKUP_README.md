# ScorecardTrakker Backup Scripts

This directory contains backup scripts to safely backup your ScorecardTrakker project.

## 🚨 Why the Original Backup Failed

The error you encountered happened because you tried to backup the raw PostgreSQL data files while the database was running. PostgreSQL locks these files during operation, preventing external tools like WinRAR from accessing them.

## 📁 Available Backup Scripts

### 1. `backup_scorecardtrakker.bat` (Windows Batch)
- **Purpose**: Database-only backup
- **Usage**: Double-click to run
- **Output**: Creates a `.sql` dump file in the `backups/` folder

### 2. `backup_scorecardtrakker.ps1` (PowerShell)
- **Purpose**: Database-only backup (PowerShell version)
- **Usage**: Right-click → "Run with PowerShell"
- **Output**: Creates a `.sql` dump file in the `backups/` folder

### 3. `backup_full_project.ps1` (PowerShell - Recommended)
- **Purpose**: Complete project backup (code + database)
- **Usage**: Right-click → "Run with PowerShell"
- **Output**: Creates both a `.zip` file (project) and `.sql` file (database)

## 🚀 Quick Start

### Option 1: Database Only
```bash
# Run the batch file
backup_scorecardtrakker.bat

# OR run PowerShell version
.\backup_scorecardtrakker.ps1
```

### Option 2: Full Project (Recommended)
```bash
# Run the full backup script
.\backup_full_project.ps1
```

## 📋 What Gets Backed Up

### Database Backup Includes:
- All tables and data
- Database schema
- User permissions
- Database configuration

### Full Project Backup Includes:
- ✅ All source code (backend & frontend)
- ✅ Database configuration files
- ✅ Documentation and scripts
- ✅ Database dump (if container is running)
- ❌ Excludes: `node_modules`, `vendor`, database data files, logs, `tmp`

## 🔄 How to Restore

### Restore Database:
```bash
# Copy the .sql file to your project directory, then:
docker exec -i scorecardtrakker_postgres_database psql -U scorecardtrakker_user -d scorecardtrakker < backup_file.sql
```

### Restore Full Project:
1. Extract the `.zip` file to a new directory
2. Run `docker-compose up -d` in the database directory
3. Restore the database using the method above

## ⚠️ Prerequisites

- Docker must be running
- PostgreSQL container should be running for database backup
- PowerShell execution policy may need to be set (if using .ps1 files)

### Fix PowerShell Execution Policy (if needed):
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

## 📁 Backup Location

All backups are saved to: `./backups/`

## 🕒 Backup Naming Convention

- Database: `scorecardtrakker_backup_YYYYMMDD_HHMMSS.sql`
- Project: `scorecardtrakker_project_YYYYMMDD_HHMMSS.zip`

## 💡 Tips

1. **Run full project backup** for complete system backup
2. **Run database backup** for quick data-only backup
3. **Keep multiple backups** for different time periods
4. **Test restore process** occasionally to ensure backups work
5. **Automate backups** by scheduling the scripts

## 🔧 Troubleshooting

### "Container not running" error:
```bash
cd scorecardtrakker-database
docker-compose up -d
```

### "PowerShell execution policy" error:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### "Permission denied" error:
- Run PowerShell as Administrator
- Or use the `.bat` file instead
