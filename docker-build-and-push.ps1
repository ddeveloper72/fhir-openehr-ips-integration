# Docker Build and Push Script
# Builds UI image and pushes to Docker Hub

param(
    [string]$DockerUsername = "ddeveloper72",
    [string]$Version = "latest"
)

Write-Host "🐳 Building and pushing Docker images..." -ForegroundColor Cyan
Write-Host "Username: $DockerUsername" -ForegroundColor Yellow
Write-Host "Version: $Version" -ForegroundColor Yellow

# Build UI image
Write-Host "`n📦 Building UI image..." -ForegroundColor Cyan
docker build -t ${DockerUsername}/fhir-openehr-ui:${Version} ./ui

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ UI image built successfully" -ForegroundColor Green
} else {
    Write-Host "✗ UI image build failed" -ForegroundColor Red
    exit 1
}

# Login to Docker Hub
Write-Host "`n🔐 Logging in to Docker Hub..." -ForegroundColor Cyan
docker login

# Push UI image
Write-Host "`n⬆️  Pushing UI image..." -ForegroundColor Cyan
docker push ${DockerUsername}/fhir-openehr-ui:${Version}

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ UI image pushed successfully" -ForegroundColor Green
    Write-Host "`n🎉 Done! Image available at:" -ForegroundColor Cyan
    Write-Host "   docker pull ${DockerUsername}/fhir-openehr-ui:${Version}" -ForegroundColor Yellow
} else {
    Write-Host "✗ Push failed" -ForegroundColor Red
    exit 1
}

Write-Host "`n📝 Next steps:" -ForegroundColor Cyan
Write-Host "1. Create a simplified docker-compose.yml for users" -ForegroundColor White
Write-Host "2. Share the docker-compose.yml and config files" -ForegroundColor White
Write-Host "3. Users run: docker compose up -d" -ForegroundColor White
