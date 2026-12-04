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
Write-Host "Live App PID: $pidNum"
& $adb -s ZA22386FMP forward tcp:9223 "localabstract:webview_devtools_remote_$pidNum"
Start-Sleep -Seconds 1

# Capture 1: Main screen (verify enlarged fire/smoke icon and top bar)
cmd /c "$adb -s ZA22386FMP exec-out screencap -p > s:\Fashion_App\verify-01-main.png"
Write-Host "Captured verify-01-main.png"

# Capture 2: Streak Calendar (verify '🔥 0' and bottom 3-segment placement)
node -e "
const http = require('http');
http.get('http://127.0.0.1:9223/json', (res) => {
  let d = ''; res.on('data', c => d += c);
  res.on('end', () => {
    const t = JSON.parse(d)[0];
    const ws = new globalThis.WebSocket(t.webSocketDebuggerUrl);
    ws.onopen = () => {
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'window.app.openStreakModal()' } }));
      setTimeout(() => ws.close(), 500);
    };
  });
});"
Start-Sleep -Seconds 1
cmd /c "$adb -s ZA22386FMP exec-out screencap -p > s:\Fashion_App\verify-02-cal.png"
Write-Host "Captured verify-02-cal.png"

# Capture 3: Premium Screen (verify back button clear of status bar)
node -e "
const http = require('http');
http.get('http://127.0.0.1:9223/json', (res) => {
  let d = ''; res.on('data', c => d += c);
  res.on('end', () => {
    const t = JSON.parse(d)[0];
    const ws = new globalThis.WebSocket(t.webSocketDebuggerUrl);
    ws.onopen = () => {
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'window.app.closeStreakModal(); window.app.goToScreen(\"premium\");' } }));
      setTimeout(() => ws.close(), 500);
    };
  });
});"
Start-Sleep -Seconds 1
cmd /c "$adb -s ZA22386FMP exec-out screencap -p > s:\Fashion_App\verify-03-premium.png"
Write-Host "Captured verify-03-premium.png"

# Capture 4: Weekly Planning Screen (verify back button clear of status bar)
node -e "
const http = require('http');
http.get('http://127.0.0.1:9223/json', (res) => {
  let d = ''; res.on('data', c => d += c);
  res.on('end', () => {
    const t = JSON.parse(d)[0];
    const ws = new globalThis.WebSocket(t.webSocketDebuggerUrl);
    ws.onopen = () => {
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'window.app.goToScreen(\"weekly-planning\");' } }));
      setTimeout(() => ws.close(), 500);
    };
  });
});"
Start-Sleep -Seconds 1
cmd /c "$adb -s ZA22386FMP exec-out screencap -p > s:\Fashion_App\verify-04-planner.png"
Write-Host "Captured verify-04-planner.png"

# Return to today screen
node -e "
const http = require('http');
http.get('http://127.0.0.1:9223/json', (res) => {
  let d = ''; res.on('data', c => d += c);
  res.on('end', () => {
    const t = JSON.parse(d)[0];
    const ws = new globalThis.WebSocket(t.webSocketDebuggerUrl);
    ws.onopen = () => {
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'window.app.goToScreen(\"today\");' } }));
      setTimeout(() => ws.close(), 500);
    };
  });
});"
