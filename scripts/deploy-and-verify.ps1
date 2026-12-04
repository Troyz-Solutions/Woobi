Copy-Item 's:\Fashion_App\android-app\app\build\outputs\apk\release\app-release.apk' 's:\Fashion_App\woobi.apk' -Force
Copy-Item 's:\Fashion_App\android-app\app\build\outputs\bundle\release\app-release.aab' 's:\Fashion_App\woobi.aab' -Force
Copy-Item 's:\Fashion_App\android-app\app\build\outputs\mapping\release\mapping.txt' 's:\Fashion_App\mapping.txt' -Force

$adb = 'C:\Users\suriy\AppData\Local\Android\Sdk\platform-tools\adb.exe'
Write-Host "Installing to phone..."
& $adb -s ZA22386FMP install -r 's:\Fashion_App\woobi.apk'

Write-Host "Restarting app on phone..."
& $adb -s ZA22386FMP shell am force-stop com.woobi.fashion
& $adb -s ZA22386FMP shell am start -n com.woobi.fashion/com.example.aurawardrobe.MainActivity
Start-Sleep -Seconds 5

$pidNum = (& $adb -s ZA22386FMP shell pidof com.woobi.fashion)
if ($pidNum) { $pidNum = $pidNum.Trim() }
Write-Host "New App PID: $pidNum"

& $adb -s ZA22386FMP forward tcp:9223 "localabstract:webview_devtools_remote_$pidNum"
Start-Sleep -Seconds 1

Write-Host "--- Inspecting Triangles & Lights ---"
node scripts/inspect-triangles-lights.js
Start-Sleep -Seconds 1

Write-Host "--- Profiling Live Performance & FPS ---"
node scripts/profile-performance.js
