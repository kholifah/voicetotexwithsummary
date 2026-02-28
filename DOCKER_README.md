# Docker Setup for Voice Summary Backend

This directory contains the Docker configuration to containerize the backend service for production deployment.

## Prerequisites

- Docker Desktop installed and running.
- Docker Hub account (for pushing images).

## Configuration Files

1.  **`Dockerfile`**: Defines the multi-stage build process for the Python application.
2.  **`.dockerignore`**: Specifies files to exclude from the Docker context.
3.  **`docker-compose.yml`**: Orchestrates the backend service for local development.
4.  **`build_push.ps1`**: PowerShell script to automate building, tagging, and pushing to Docker Hub.

## How to Build and Run Locally

1.  Navigate to the project root.
2.  Run with Docker Compose:
    ```powershell
    docker-compose up --build
    ```
3.  The backend will be available at `http://localhost:5001`.

## How to Push to Production (Docker Hub)

1.  Open `build_push.ps1` and update the following variables:
    - `$DOCKER_HUB_USER`: Your Docker Hub username.
    - `$VERSION`: The version tag (e.g., `1.0.0`).

2.  Run the script in PowerShell:
    ```powershell
    .\build_push.ps1
    ```

3.  The script will:
    - Log you into Docker Hub.
    - Build the image.
    - Tag it with both the specific version and `latest`.
    - Push the images to your Docker Hub repository.

## Environment Variables

Ensure your `.env` file in the `backend/` directory is populated before building, or configure environment variables in your deployment platform (e.g., Kubernetes, AWS ECS, DigitalOcean App Platform).

Key variables:
- `GROQ_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_KEY`
- `PORT` (Default: 5001)
