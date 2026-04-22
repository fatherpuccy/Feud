const fs = require('fs');
const p = 'scripts/write_onboarding_xs.js';
let s = fs.readFileSync(p, 'utf8');
s = s.replace('|set:"type":"express"', '|set:"type":"express"\n            |set:"business_type":"individual"');
fs.writeFileSync(p, s, 'utf8');
console.log('Patched. Occurrences replaced:', (s.match(/business_type/g)||[]).length);
