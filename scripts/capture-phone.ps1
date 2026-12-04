$adb = 'C:\Users\suriy\AppData\Local\Android\Sdk\platform-tools\adb.exe'
$pidNum = (& $adb -s ZA22386FMP shell pidof com.woobi.fashion)
if ($pidNum) { $pidNum = $pidNum.Trim() }
& $adb -s ZA22386FMP forward tcp:9223 "localabstract:webview_devtools_remote_$pidNum"
node scripts/show-streak-cal.js
Start-Sleep -Seconds 1
& $adb -s ZA22386FMP exec-out screencap -p > 's:\Fashion_App\phone-screen-cal.png'
Get-Item 's:\Fashion_App\phone-screen-cal.png' | Select-Object Length
