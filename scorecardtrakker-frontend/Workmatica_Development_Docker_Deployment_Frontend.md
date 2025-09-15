**Workmatica Frontend - Docker Development Guide** 

**Step-by-Step Docker Development Process** 

Follow these steps to build and run the Workmatica Frontend development environment using Docker: 

**1. Build and Run with Environment File** 

Use the following command to build and start the container using your `.env.development` file: 

**`docker compose --env-file .env.development -f docker-compose-development.yml up --build`** 

**2. Run in Detached Mode (Optional)** 

To keep the container running even after closing the terminal, run it in detached mode: 

**`docker compose --env-file .env.development -f docker-compose-development.yml up -d --build`** 

**3. Stop and Remove Containers, Volumes, and Orphans** 

To cleanly shut down and remove all containers, volumes, and orphan containers: 

**`docker compose --env-file .env.development -f docker-compose-development.yml down -v --remove-orphans`** 

**4. Changing the VITE_PORT** 

To change the development server port: 

- Open `.env.development` 

- Update the value of `VITE_PORT`, for example: 

**`VITE_PORT=5001`**  

- Then rerun the docker compose command. 

Make sure to update the port mapping in your browser (e.g., http://localhost:5001).

**5. Current Configuration**

**Service Name**: `scorecardtrakker-frontend`  
**Network**: `workmatica_network`  
**Default Port**: `5001`  
**API Base URL**: `http://localhost:97/api`  
**Environment**: Development mode with hot reloading