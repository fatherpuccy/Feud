const fs = require('fs');
let c = fs.readFileSync('src/pages/FeudMarketplace.jsx', 'utf8');

c = c.replace(/className=\"relative min-h-screen bg-white text-neutral-900 selection:bg-neutral-900 selection:text-white font-sans antialiased flex flex-col\"/, 'className="relative min-h-screen text-white font-sans antialiased flex flex-col"');
c = c.replace(/<header className="sticky top-0 z-50 w-full bg-white\/90 backdrop-blur-md border-b border-neutral-100">/g, `<div className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#F97316] via-[#FB923C] to-[#FCA5A5]"><div className="absolute -left-1/4 -top-1/4 h-[800px] w-[800px] rounded-full bg-white/20 blur-[120px] mix-blend-overlay" /><div className="absolute -bottom-1/4 -right-1/4 h-[600px] w-[600px] rounded-full bg-[#fcd34d]/20 blur-[100px] mix-blend-overlay" /></div>
      <header className="sticky top-0 z-50 w-full bg-white/10 backdrop-blur-md border-b border-white/20">`);

c = c.replace(/style={{ filter: "invert\\(1\\)" }}/g, '');
c = c.replace(/bg-neutral-900/g, 'bg-orange-500');
c = c.replace(/hover:bg-neutral-800/g, 'hover:bg-orange-600');
c = c.replace(/bg-white\/85/g, 'bg-white/20');
c = c.replace(/text-neutral-900/g, 'text-gray-900');

fs.writeFileSync('src/pages/FeudMarketplace.jsx', c);
console.log("Done");
