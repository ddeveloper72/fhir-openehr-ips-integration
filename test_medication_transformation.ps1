# Test MedicationStatement Transformation

# This script tests the automatic transformation from MedicationStatement to MedicationAdministration

Write-Host "Testing MedicationStatement to MedicationAdministration transformation..." -ForegroundColor Cyan

# Wait for services to be ready
Write-Host "`nWaiting for Firely Server..." -ForegroundColor Yellow
$maxAttempts = 60
$attempt = 0
do {
    $attempt++
    Start-Sleep -Seconds 5
    try {
        $result = Invoke-RestMethod -Uri "http://localhost:4080/metadata" -TimeoutSec 3 -ErrorAction SilentlyContinue
        if ($result.fhirVersion) {
            Write-Host "[READY] Firely is up!" -ForegroundColor Green
            break
        }
    } catch {
        Write-Host "." -NoNewline
    }
} while ($attempt -lt $maxAttempts)

if ($attempt -ge $maxAttempts) {
    Write-Host "`n[TIMEOUT] Firely not ready" -ForegroundColor Red
    exit 1
}

# Create test patient
Write-Host "`nCreating test patient..." -ForegroundColor Cyan
$bundleData = Get-Content "tutorial\workspace\Patrick_Murphy_bundle.json" -Raw | ConvertFrom-Json
$patientEntry = $bundleData.entry | Where-Object { $_.resource.resourceType -eq "Patient" }
$patientResource = $patientEntry.resource
$patientResource.id = $null

$patient = Invoke-RestMethod -Uri "http://localhost:4080/Patient" -Method Post -Body ($patientResource | ConvertTo-Json -Depth 10) -ContentType "application/fhir+json"
$patientId = $patient.id
Write-Host "Created patient: $patientId" -ForegroundColor Green

# Prepare bundle with MedicationStatement
Write-Host "`nPreparing IPS Bundle with MedicationStatement..." -ForegroundColor Cyan
$oldRef = $patientEntry.fullUrl
$bundleData.entry | ForEach-Object { 
    if ($_.resource.subject -and $_.resource.subject.reference -eq $oldRef) { 
        $_.resource.subject.reference = "Patient/$patientId" 
    }
    if ($_.resource.patient -and $_.resource.patient.reference -eq $oldRef) { 
        $_.resource.patient.reference = "Patient/$patientId" 
    } 
}
$bundleData.entry = $bundleData.entry | Where-Object { $_.resource.resourceType -ne "Patient" }

# Count MedicationStatements before submission
$medStatements = $bundleData.entry | Where-Object { $_.resource.resourceType -eq "MedicationStatement" }
Write-Host "Bundle contains $($medStatements.Count) MedicationStatement resource(s)" -ForegroundColor Yellow

# Submit bundle (UI will transform to MedicationAdministration)
Write-Host "`nSubmitting bundle..." -ForegroundColor Cyan
try {
    Invoke-RestMethod -Uri "http://localhost:4080/" -Method Post -Body ($bundleData | ConvertTo-Json -Depth 50) -ContentType "application/fhir+json" | Out-Null
    Write-Host "[SUCCESS] Bundle submitted" -ForegroundColor Green
} catch {
    Write-Host "[ERROR] Bundle submission failed: $_" -ForegroundColor Red
    exit 1
}

Start-Sleep -Seconds 3

# Verify medications were stored
Write-Host "`nVerifying medications..." -ForegroundColor Cyan
$medications = Invoke-RestMethod -Uri "http://localhost:4080/MedicationAdministration?patient=$patientId"

if ($medications.entry -and $medications.entry.Count -gt 0) {
    Write-Host "`n[SUCCESS] $($medications.entry.Count) medication(s) stored as MedicationAdministration!" -ForegroundColor Green
    Write-Host "`nTransformation verified:" -ForegroundColor Cyan
    Write-Host "  - Input: $($medStatements.Count) MedicationStatement" -ForegroundColor White
    Write-Host "  - Output: $($medications.entry.Count) MedicationAdministration" -ForegroundColor White
    
    # Get patient summary
    $summary = Invoke-RestMethod -Uri "http://localhost:4080/Patient/$patientId/`$summary"
    Write-Host "`nPatient Summary Contents:" -ForegroundColor Cyan
    $summary.entry | Group-Object { $_.resource.resourceType } | Format-Table Name, Count -AutoSize
    
    Write-Host "`nView in UI: http://localhost:3000/summary/$patientId" -ForegroundColor Green
    
} else {
    Write-Host "`n[FAIL] No medications stored" -ForegroundColor Red
    Write-Host "Checking for errors..." -ForegroundColor Yellow
    docker logs openfhir 2>&1 | Select-String "MedicationStatement|Medication|ERROR" -Context 0,1 | Select-Object -Last 10
    exit 1
}

Write-Host "`n=== Test Complete ===" -ForegroundColor Green
