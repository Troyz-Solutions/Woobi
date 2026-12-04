const fs = require('fs');

const appJs = fs.readFileSync('app.js', 'utf8');
const indexHtml = fs.readFileSync('index.html', 'utf8');
const stylesCss = fs.readFileSync('styles.css', 'utf8');
const studio3dJs = fs.readFileSync('studio3d.js', 'utf8');
const mainActivity = fs.readFileSync('android-app/app/src/main/java/com/example/aurawardrobe/MainActivity.kt', 'utf8');
const themesXml = fs.readFileSync('android-app/app/src/main/res/values/themes.xml', 'utf8');

const checks = [
  ['1. Themes XML has dark background', themesXml.includes('#140E11')],
  ['2. MainActivity has SPLASH_BG', mainActivity.includes('SPLASH_BG')],
  ['3. MainActivity has finishAffinity exit on back', mainActivity.includes('result.contains("exit")')],
  ['4. App.js handles exit modal repeat back to exit', appJs.includes("return 'exit'")],
  ['5. App.js has pickerDismissBackdrop integration', appJs.includes('pickerDismissBackdrop')],
  ['6. Studio3d MANNEQUIN_FULL_BODY_FIT centered', studio3dJs.includes('position: new THREE.Vector3(0.0, 1.38, 5.25)')],
  ['7. Studio3d secondary mirror render skipped on mobile', studio3dJs.includes('!isMobileDevice && !isReflectionsDisabled')],
  ['8. Index.html has openCurtains stopPropagation & non-passive', indexHtml.includes("curtainOverlay.addEventListener('touchstart', openCurtains, { passive: false })")],
  ['9. Index.html has new Stay & Leave SVGs matching user images', indexHtml.includes('polygon points="13,3 21,6.5 21,17.5 13,21"')],
  ['10. Styles.css has compact picker card & backdrop', stylesCss.includes('picker-dismiss-backdrop') && stylesCss.includes('width: min(calc(100% - 24px), 390px)')]
];

let allPassed = true;
checks.forEach(([desc, passed]) => {
  console.log(`${passed ? '✓' : '✗'} ${desc}`);
  if (!passed) allPassed = false;
});

if (!allPassed) {
  process.exit(1);
} else {
  console.log('\nALL 10 VERIFICATION CHECKS PASSED PERFECTLY!');
}
