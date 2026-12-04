$adb = 'C:\Users\suriy\AppData\Local\Android\Sdk\platform-tools\adb.exe'
& $adb -s ZA22386FMP shell am force-stop com.woobi.fashion
& $adb -s ZA22386FMP shell am start -n com.woobi.fashion/com.example.aurawardrobe.MainActivity
Start-Sleep -Seconds 4
$pidNum = (& $adb -s ZA22386FMP shell pidof com.woobi.fashion).Trim()
Write-Host "App PID: $pidNum"
$unixLines = & $adb -s ZA22386FMP shell cat /proc/net/unix
$socketLine = $unixLines | Select-String "webview_devtools_remote_$pidNum"
if (-not $socketLine) {
    $socketLine = $unixLines | Select-String "webview_devtools_remote"
}
Write-Host "Found socket: $socketLine"
if ($socketLine -match "webview_devtools_remote_(\d+)") {
    $targetPid = $Matches[1]
    & $adb -s ZA22386FMP forward tcp:9223 "localabstract:webview_devtools_remote_$targetPid"
    Write-Host "Forwarded 9223 to webview_devtools_remote_$targetPid"
}
