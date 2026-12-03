# Builds the folder to upload to a Hugging Face Docker Space: code + models, WITHOUT .env, databases,
# uploads, backups or the virtual environment.
#
#   cd C:\TaxSync-AI
#   powershell -ExecutionPolicy Bypass -File deploy\huggingface\prepare_space.ps1
#   (default output: C:\TaxSync-Space ; another place: -Out D:\space)
param([string]$Out = "C:\TaxSync-Space")
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)          # deploy\huggingface -> project root
$marker = ".taxsync-space"

foreach ($m in "cnn", "layoutlmv3", "spacy_ner") {
    if (-not (Test-Path "$root\backend\models\$m")) { throw "backend\models\$m is missing - the Space needs all three models" }
}
if (Test-Path $Out) {
    if (-not (Test-Path "$Out\$marker")) { throw "$Out exists and was not made by this script - choose another -Out folder" }
    Remove-Item $Out -Recurse -Force
}
New-Item -ItemType Directory $Out | Out-Null
New-Item -ItemType File "$Out\$marker" | Out-Null

function Copy-Tree($from, $to, $skipDirs, $skipFiles) {
    $a = @($from, $to, "/E", "/NFL", "/NDL", "/NJH", "/NJS", "/NP")
    if ($skipDirs) { $a += "/XD"; $a += $skipDirs }
    if ($skipFiles) { $a += "/XF"; $a += $skipFiles }
    robocopy @a | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "copy failed: $from" }       # robocopy: 0-7 = success
}
Copy-Tree "$root\backend" "$Out\backend" @(".venv", "__pycache__", "uploads", "training_data", ".pytest_cache", "output") `
          @(".env", "*.db", "*.db-wal", "*.db-shm", "*.dump", "*.bak")
Copy-Tree "$root\frontend" "$Out\frontend" @("node_modules", "dist", "e2e-report", "test-results") @()
Copy-Item "$PSScriptRoot\Dockerfile" "$Out\Dockerfile"
Copy-Item "$PSScriptRoot\README.md" "$Out\README.md"
Copy-Item "$PSScriptRoot\dockerignore.txt" "$Out\.dockerignore"

# never upload secrets or personal data
$bad = Get-ChildItem $Out -Recurse -Force -File | Where-Object { $_.Name -eq ".env" -or $_.Extension -in ".db", ".dump" }
if ($bad) { Remove-Item $Out -Recurse -Force; throw "found a secret / database file ($($bad[0].FullName)) - nothing was prepared" }

$size = (Get-ChildItem $Out -Recurse -File | Measure-Object Length -Sum).Sum / 1MB
Write-Host ("ready: {0}  ({1:N0} MB, no .env, no database)" -f $Out, $size)
Write-Host "next:  hf upload <your-hf-name>/taxsync-ai $Out . --repo-type space"
