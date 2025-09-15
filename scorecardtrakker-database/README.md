# Workmatica Database Template

## Quick Start

### 1. Run Database
```bash
# inside project directory run
docker compose up --build -d
```

### 2. Access Database
- **pgAdmin Web Interface**: http://localhost:8009
  - Email: `admin@admin.com`
  - Password: `admin123`

### 3. Stop Database
```bash
docker compose down
```

## Detailed Setup Guide

### Prerequisites
- Docker and Docker Compose installed
- PostgreSQL 17 dump files in `initial_data/` folder

### Step-by-Step Setup

#### Step 1: Start Database Containers
```bash
cd Workmatica-Database-Template
docker compose up --build -d
```

#### Step 2: Verify Containers Running
```bash
docker ps | grep workmatica_template
```
Expected output:
- `workmatica_template_postgres_database` (port 5433)
- `workmatica_template_pgadmin` (port 8009)

#### Step 3: Check Database Status
```bash
# List databases
docker exec workmatica_template_postgres_database psql -U workmatica_user -l

# Check if database is empty
docker exec workmatica_template_postgres_database psql -U workmatica_user -d workmatica -c "\dt"
```

#### Step 4: Import Main Database (workmatica.dump)
```bash
# Import main database
docker run --rm -it --network workmatica_network -e PGPASSWORD=securepassword -v $PWD:/backup postgres:17 pg_restore -h postgres_workmatica_template -p 5432 -U workmatica_user -d workmatica /backup/initial_data/workmatica.dump
```

#### Step 5: Verify Main Database Import
```bash
# Check tables created
docker exec workmatica_template_postgres_database psql -U workmatica_user -d workmatica -c "\dt"

# Check data imported
docker exec workmatica_template_postgres_database psql -U workmatica_user -d workmatica -c "SELECT COUNT(*) FROM users;"
```

#### Step 6: Import Client Database (200001.dump)
```bash
# Create client database
docker exec workmatica_template_postgres_database createdb -U workmatica_user 200001

# Import client database
docker run --rm -it --network workmatica_network -e PGPASSWORD=securepassword -v $PWD:/backup postgres:17 pg_restore -h postgres_workmatica_template -p 5432 -U workmatica_user -d 200001 /backup/initial_data/200001.dump
```

#### Step 7: Verify Client Database Import
```bash
# Check client database tables
docker exec workmatica_template_postgres_database psql -U workmatica_user -d 200001 -c "\dt"

# Check client data
docker exec workmatica_template_postgres_database psql -U workmatica_user -d 200001 -c "SELECT COUNT(*) FROM users;"
```

### Step 8: Configure pgAdmin
1. Open http://localhost:8009
2. Login: `admin@admin.com` / `admin123`
3. Add server connection:
   - **Host**: `postgres_workmatica_template`
   - **Port**: `5432`
   - **Database**: `workmatica` (or `200001` for client)
   - **Username**: `workmatica_user`
   - **Password**: `securepassword`

## Database Details

### Main Database (workmatica)
- **Database**: workmatica
- **Username**: workmatica_user
- **Password**: securepassword
- **Tables**: 28 tables
- **Users**: 12 users (after import)

### Client Database (200001)
- **Database**: 200001
- **Username**: workmatica_user
- **Password**: securepassword
- **Tables**: 28 tables
- **Purpose**: Client-specific data

## Ports Used
- **5433**: PostgreSQL Database (host access)
- **8009**: pgAdmin Web Interface

## Troubleshooting

### Container Issues
```bash
# Restart containers
docker compose down
docker compose up -d

# Check logs
docker logs workmatica_template_postgres_database
```

### Import Issues
- **Version mismatch**: Use PostgreSQL 17 container for import
- **Ownership errors**: Warnings can be ignored, data still imports
- **Connection refused**: Check if containers are running

### Database Access
```bash
# Connect to main database
docker exec -it workmatica_template_postgres_database psql -U workmatica_user -d workmatica

# Connect to client database
docker exec -it workmatica_template_postgres_database psql -U workmatica_user -d 200001
```

## File Structure
```
Workmatica-Database-Template/
├── docker-compose.yml
├── Dockerfile
├── initial_data/
│   ├── workmatica.dump
│   └── 200001.dump
└── postgres_data/
``` 