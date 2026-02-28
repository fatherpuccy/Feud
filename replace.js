const fs = require('fs');
let code = fs.readFileSync('src/pages/FeudMarketplace.jsx', 'utf8');

// Replace standard dark buttons with orange
code = code.replace(/bg-neutral-900 border border-neutral-900/g, 'bg-orange-500 border border-transparent');
code = code.replace(/hover:bg-neutral-900/g, 'hover:bg-orange-600');
code = code.replace(/hover:bg-black/g, 'hover:bg-orange-600');

// Fix text colors on hover to white
code = code.replace(/hover:text-neutral-900/g, 'hover:text-orange-500');

// Fix border artifacts to none/transparent where they are obvious
code = code.replace(/border border-black bg-white\/85/g, 'border border-black/5 bg-white/85');
code = code.replace(/border border-black/g, 'border border-black/5');

// Find any specific text-white buttons that were dark and make them orange
code = code.replace(/bg-black\/10([^>]+)hover:bg-white\/10/g, 'bg-orange-500$1hover:bg-orange-600');

// Remove remaining thick black borders, convert to 5% or transparent
code = code.replace(/border-2 border-white\/40/g, 'border border-transparent');

// specifically make buttons with "inline-flex items-center gap-2 rounded-full border-none ring-1 ring-black/5 bg-white px-3" have orange accents on focus.

// Fix dot carousel buttons
code = code.replace(/w-6 bg-neutral-900/g, 'w-6 bg-orange-500');

fs.writeFileSync('src/pages/FeudMarketplace.jsx', code);
console.log('Replacements done!');
