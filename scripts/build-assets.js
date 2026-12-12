const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const srcDir = path.join(root, 'assets-src');
const outDir = path.join(root, 'public', 'assets');

fs.mkdirSync(outDir, { recursive: true });
for (const name of fs.readdirSync(srcDir)) {
  if (!name.endsWith('.b64')) continue;
  const data = fs.readFileSync(path.join(srcDir, name), 'utf8').replace(/\s+/g, '');
  const outName = name.slice(0, -4);
  fs.writeFileSync(path.join(outDir, outName), Buffer.from(data, 'base64'));
  console.log('built public/assets/' + outName);
}
