const fs = require('fs');
const code = fs.readFileSync('src/pages/FeudMarketplace.jsx', 'utf8');
const lines = code.split('\n');
const queries = ['isSearchMode', 'buildSearchURL', 'useNavigate', '!isSearchMode', 'navigate("/marketplace")', 'const isSearchMode'];
queries.forEach(q => {
  const idx = lines.findIndex(l => l.includes(q));
  console.log(`${q}: ${idx >= 0 ? 'line ' + (idx + 1) : 'NOT FOUND'}`);
});
console.log('Total lines:', lines.length);
