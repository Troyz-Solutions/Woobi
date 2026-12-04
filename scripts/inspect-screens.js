const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');

function extractElement(id) {
  const start = html.indexOf(`id="${id}"`);
  if (start === -1) return `id="${id}" not found`;
  // find tag start
  let tagStart = html.lastIndexOf('<', start);
  let tagEnd = html.indexOf('>', start);
  const tagName = html.slice(tagStart + 1, tagEnd).split(/\s+/)[0];
  
  // extract snippet
  return html.slice(tagStart, tagStart + 800) + '...';
}

console.log('=== SIGNIN SCREEN SNIPPET ===');
console.log(extractElement('signin'));

console.log('=== TODAY-RECOMMENDATION SCREEN SNIPPET ===');
console.log(extractElement('today-recommendation'));
