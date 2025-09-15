# ScorecardTrakker Backup Guide

This guide explains how to properly backup and restore your ScorecardTrakker project.

## 🚀 Quick Start

### Essential Files Backup (Recommended - Fast)
```powershell
.\backup_essential.ps1
```
**Time**: 30 seconds - 2 minutes  
**Size**: 5-20 MB  
**Includes**: All source code, configs, data

### Full Project Backup (Complete - Slower)
```powershell
.\backup_full_project.ps1
```
**Time**: 2-10 minutes  
**Size**: 100-500 MB  
**Includes**: Everything including dependencies

## 📁 What Gets Backed Up

### Essential Backup Includes:
- ✅ **All source code** (PHP, JavaScript, React components)
- ✅ **All configuration files** (composer.json, package.json, docker-compose.yml)
- ✅ **Database schema and initial data**
- ✅ **Documentation and scripts**
- ✅ **Database dump** (all your data)
- ✅ **Project structure and files**

### Essential Backup Excludes:
- ❌ `node_modules/` (can be reinstalled with `npm install`)
- ❌ `vendor/` (can be reinstalled with `composer install`)
- ❌ `dist/` (can be regenerated with `npm run build`)
- ❌ Database data files (use SQL dump instead)
- ❌ Log files and temporary files

## 🔄 How to Restore from Backup

### Step 1: Extract the Backup
1. Extract the ZIP file to a new directory
2. Navigate to the extracted folder

### Step 2: Restore Dependencies
```bash
# Backend dependencies
cd scorecardtrakker-backend
composer install

# Frontend dependencies
cd ../scorecardtrakker-frontend
npm install
```

### Step 3: Restore Database
```bash
# Start the database
cd ../scorecardtrakker-database
docker-compose up -d

# Wait for database to start, then restore data
docker exec -i scorecardtrakker_postgres_database psql -U scorecardtrakker_user -d scorecardtrakker < ../backups/scorecardtrakker_database_YYYYMMDD_HHMMSS.sql
```

### Step 4: Build Frontend (if needed)
```bash
cd scorecardtrakker-frontend
npm run build
```

### Step 5: Start the Application
```bash
# Backend (if using Docker)
cd scorecardtrakker-backend
docker-compose up -d

# Frontend
cd scorecardtrakker-frontend
npm run dev
```

## 📋 Backup Scripts Comparison

| Script | Speed | Size | Use Case |
|--------|-------|------|----------|
| `backup_essential.ps1` | ⚡ Fast | 📦 Small | Daily backups, quick restore |
| `backup_full_project.ps1` | 🐌 Slow | 📦 Large | Complete system backup |
| `backup_scorecardtrakker.ps1` | ⚡ Fast | 📦 Tiny | Database only |

## 🎯 When to Use Each Backup

### Use Essential Backup When:
- ✅ Making regular backups
- ✅ Sharing project with team
- ✅ Moving between computers
- ✅ Quick restore needed

### Use Full Backup When:
- ✅ Archiving complete system
- ✅ Need exact environment replica
- ✅ Don't want to reinstall dependencies

### Use Database Backup When:
- ✅ Only data changed
- ✅ Quick data backup needed
- ✅ Testing database changes

## ⚡ Speed Optimization Tips

### For Faster Backups:
1. **Use essential backup** for regular use
2. **Close unnecessary applications** during backup
3. **Use SSD storage** for faster file operations
4. **Run during low system usage**

### For Faster Restores:
1. **Pre-install Node.js and Composer** on target system
2. **Use essential backup** for faster extraction
3. **Have Docker ready** for database restore

## 🔧 Troubleshooting

### "PowerShell execution policy" error:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### "Container not running" error:
```bash
cd scorecardtrakker-database
docker-compose up -d
```

### "Permission denied" error:
- Run PowerShell as Administrator
- Or use the `.bat` files instead

### "Long path" error:
- Use the essential backup script
- It excludes problematic long-path files

## 📅 Recommended Backup Schedule

### Daily (Essential):
- Run `backup_essential.ps1` every day
- Keep last 7 days of backups

### Weekly (Full):
- Run `backup_full_project.ps1` once a week
- Keep last 4 weeks of backups

### Before Major Changes:
- Always backup before:
  - Database migrations
  - Major code changes
  - System updates
  - Deployment

## 🗂️ Backup Organization

### File Naming:
- `scorecardtrakker_essential_YYYYMMDD_HHMMSS.zip`
- `scorecardtrakker_database_YYYYMMDD_HHMMSS.sql`
- `scorecardtrakker_project_YYYYMMDD_HHMMSS.zip`

### Storage Location:
- Local: `./backups/`
- Cloud: Upload to Google Drive, OneDrive, etc.
- Version Control: Commit essential backups to Git

## 🚨 Important Notes

1. **Test your backups** - Periodically restore from backup to ensure they work
2. **Keep multiple backups** - Don't rely on just one backup
3. **Store backups separately** - Keep backups on different drives/locations
4. **Document your process** - Keep notes of what each backup contains
5. **Automate when possible** - Set up scheduled backups

## 💡 Pro Tips

1. **Use Git** for code version control alongside backups
2. **Keep database dumps** in version control for schema changes
3. **Document your environment** - Keep notes of Node.js, PHP, Docker versions
4. **Test restore process** monthly to ensure backups work
5. **Use cloud storage** for off-site backup copies

## 🆘 Emergency Recovery

If you need to restore quickly:

1. **Use essential backup** (fastest)
2. **Restore database first** (most critical)
3. **Install dependencies** (composer install, npm install)
4. **Start services** (docker-compose up -d)
5. **Test functionality** (login, create scorecard)

Remember: Essential backups are usually sufficient for most recovery scenarios!
