# Konfigurasi
$IMAGE_NAME = "voice-summary-backend"
$DOCKER_HUB_USER = "adityahs37" # Ganti dengan username Docker Hub Anda
$VERSION = "1.0.0" # Ganti sesuai versi semantic versioning Anda
$LATEST = "latest"

# 1. Login ke Docker Hub (jika belum login)
Write-Host "Checking Docker login..."
docker login

# 2. Build Image
Write-Host "Building Docker image..."
docker build -t $IMAGE_NAME -f backend/Dockerfile backend/

if ($LASTEXITCODE -ne 0) {
    Write-Error "Build failed!"
    exit 1
}

# 3. Tag Image
Write-Host "Tagging image..."
$FULL_IMAGE_NAME = "$DOCKER_HUB_USER/$IMAGE_NAME"
docker tag $IMAGE_NAME "${FULL_IMAGE_NAME}:${VERSION}"
docker tag $IMAGE_NAME "${FULL_IMAGE_NAME}:${LATEST}"

# 4. Push Image
Write-Host "Pushing image to Docker Hub..."
docker push "${FULL_IMAGE_NAME}:${VERSION}"
docker push "${FULL_IMAGE_NAME}:${LATEST}"

if ($LASTEXITCODE -ne 0) {
    Write-Error "Push failed!"
    exit 1
}

Write-Host "Build and push completed successfully!"
Write-Host "Image available at: ${FULL_IMAGE_NAME}:${VERSION}"
