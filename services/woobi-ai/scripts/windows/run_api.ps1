<# Start the local Woobi AI API on http://127.0.0.1:8765 (docs at /docs). Localhost only. #>
param([string]$WoobiHome = "C:\Woobi-AI", [int]$Port = 8765)
$env:WOOBI_AI_HOME = $WoobiHome
& (Join-Path $WoobiHome ".venv\Scripts\python.exe") -m woobi_ai.api --port $Port
