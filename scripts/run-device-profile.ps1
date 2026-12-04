$adb = 'C:\Users\suriy\AppData\Local\Android\Sdk\platform-tools\adb.exe'
$pidNum = (& $adb -s ZA22386FMP shell pidof com.woobi.fashion)
if ($pidNum) {
    $pidNum = $pidNum.Trim()
}
Write-Host "Live App PID: $pidNum"
if ($pidNum) {
    & $adb -s ZA22386FMP forward tcp:9223 "localabstract:webview_devtools_remote_$pidNum"
    & $adb forward --list
    Start-Sleep -Seconds 1
    node scripts/inspect-triangles-lights.js
    Start-Sleep -Seconds 1
    node scripts/profile-performance.js
} else {
    Write-Host "App is not running. Starting..."
    & $adb -s ZA22386FMP shell am start -n com.woobi.fashion/com.example.aurawardrobe.MainActivity
}
