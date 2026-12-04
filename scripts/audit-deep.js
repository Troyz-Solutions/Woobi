const fs = require('fs');

const html = fs.readFileSync('index.html', 'utf8');

// Find all elements that look like screens: id="screen..." or data-screen="..." or <div class="screen ...">
const screenDivs = [...html.matchAll(/<div[^>]+id="([^"]+)"[^>]*class="[^"]*screen[^"]*"/gi)].map(m => m[1]);
console.log('Screens with class contains screen:', screenDivs);

// Search for screen IDs matching the goToScreen targets
const targets = [
  'today', 'welcome', 'outfit-details', 'outfit-ready', 'ai-stylist', 'custom-builder',
  'add-wardrobe', 'swap-item', 'saved', 'review-item', 'account-privacy', 'profile',
  'delete-account', 'help-support', 'today-recommendation', 'wardrobe', 'weekly-planning',
  'studio-3d', 'signin', 'community', 'explore', 'recommend'
];

targets.forEach(t => {
  const hasId = html.includes(`id="${t}"`) || html.includes(`id="screen-${t}"`) || html.includes(`id="screen_${t}"`) || html.includes(`id="page-${t}"`);
  console.log(`Target screen '${t}': ${hasId ? 'FOUND' : 'MISSING'}`);
});

// Check for Auth elements
console.log('\n--- AUTH AUDIT ---');
console.log('Contains signin:', html.includes('signin'));
console.log('Contains signup:', html.includes('signup'));
console.log('Contains forgot-password / password recovery:', html.includes('forgot') || html.includes('recovery'));

// Check for Chatbot / Seren elements
console.log('\n--- CHATBOT AUDIT ---');
console.log('Contains chat / seren:', html.includes('seren') || html.includes('chat'));

// Check for Community elements
console.log('\n--- COMMUNITY AUDIT ---');
console.log('Contains community / feed:', html.includes('community') || html.includes('feed'));

// Check for Recommendation elements
console.log('\n--- RECOMMENDATION AUDIT ---');
console.log('Contains recommendation:', html.includes('recommendation') || html.includes('recommend'));

// Check for Category exploration elements
console.log('\n--- CATEGORIES AUDIT ---');
console.log('Contains categories / explore:', html.includes('categories') || html.includes('explore'));
