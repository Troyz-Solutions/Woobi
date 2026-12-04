const fs = require('fs');

console.log('=== AUDITING CODEBASE ===');
const html = fs.readFileSync('index.html', 'utf8');

// 1. Screens
const screens = [...html.matchAll(/class="[^"]*app-screen[^"]*"[^>]*id="([^"]+)"/g)].map(m => m[1]);
console.log('App Screens found:', screens);

// 2. Modals
const modals = [...html.matchAll(/id="([a-zA-Z0-9_-]*[Mm]odal[a-zA-Z0-9_-]*)"/g)].map(m => m[1]);
console.log('Modals found:', modals);

// 3. Navigation tabs
const navTabs = [...html.matchAll(/class="[^"]*nav-item[^"]*"[^>]*data-screen="([^"]+)"/g)].map(m => m[1]);
console.log('Nav Tabs found:', navTabs);

// 4. Check backend API routes in ApiController.js
if (fs.existsSync('modules/backend/api/ApiController.js')) {
  const apiCode = fs.readFileSync('modules/backend/api/ApiController.js', 'utf8');
  const routes = [...apiCode.matchAll(/case\s+'([^']+)':/g)].map(m => m[1]);
  console.log('Backend API Route Cases:', routes);
}

// 5. Check app.js navigation router mapping
const appCode = fs.readFileSync('app.js', 'utf8');
const goToScreens = [...appCode.matchAll(/goToScreen\('([^']+)'\)/g)].map(m => m[1]);
console.log('Unique goToScreen targets:', [...new Set(goToScreens)]);
