const fs = require('fs');
let code = fs.readFileSync('src/pages/FeudMarketplace.jsx', 'utf8');

// ── Fix corrupted class names left by prior regex passes ────────────────────
// rounded-xl/5, rounded-xl/10, rounded-full/5, rounded-full/10 → strip the /N
code = code.replace(/rounded-(xl|2xl|3xl|full)\/(5|10)/g, 'rounded-$1');

// Remove any remaining border+colour combos
code = code.replace(/ border border-white\/60/g, '');
code = code.replace(/border border-white\/60 /g, '');
code = code.replace(/ border border-black\/10/g, '');
code = code.replace(/border border-black\/10 /g, '');
code = code.replace(/ border border-black\/5/g, '');
code = code.replace(/border border-black\/5 /g, '');

// Remove any remaining ring declarations on block elements
code = code.replace(/ ring-1 ring-black\/5/g, '');
code = code.replace(/ring-1 ring-black\/5 /g, '');

// Fix duplicate shadow classes
code = code.replace(/shadow-md shadow-sm/g, 'shadow-sm');
code = code.replace(/shadow-sm shadow-sm/g, 'shadow-sm');

// border-b / border-l structural separators – keep but make invisible
code = code.replace(/border-b border-black\/10/g, 'border-b border-black/5');

fs.writeFileSync('src/pages/FeudMarketplace.jsx', code);

const bad = [...new Set((code.match(/rounded-[a-z0-9\[\]]+\/[0-9]/g) || []))];
const borders = [...new Set((code.match(/border[-a-zA-Z0-9\/]*/g) || []))];
console.log('Done!');
console.log('Bad rounded classes left:', bad.join(', ') || 'none');
console.log('Remaining borders:', borders.join(', '));
