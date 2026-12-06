<# Run the test suite; results are written to services\woobi-ai\reports\test_results_windows.json #>
param([string]$WoobiHome = "C:\Woobi-AI")
$env:WOOBI_AI_HOME = $WoobiHome
Push-Location (Resolve-Path (Join-Path $PSScriptRoot "..\.."))
& (Join-Path $WoobiHome ".venv\Scripts\python.exe") -m pytest -q
$code = $LASTEXITCODE
Pop-Location
exit $code
