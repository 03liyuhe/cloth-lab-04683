import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const presetsJs = fs.readFileSync(path.join(root, '03_reference/js/presets.js'), 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(presetsJs, sandbox);
const PRESETS = sandbox.window.CLOTH_PRESETS;
const ORDER = sandbox.window.CLOTH_PRESET_ORDER || Object.keys(PRESETS);
const outDir = path.join(root, '02_assets/presets');
fs.mkdirSync(outDir, { recursive: true });

let mismatch = 0;
for (const id of ORDER) {
  const p = PRESETS[id];
  const file = path.join(outDir, id + '.json');
  const text = JSON.stringify(p, null, 2) + '\n';
  if (process.argv.includes('--check')) {
    const cur = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    if (cur !== text) { mismatch++; console.log('MISMATCH', id); }
  } else {
    fs.writeFileSync(file, text);
    console.log('wrote', path.relative(root, file));
  }
}
const catalog = ORDER.map(id => ({ id, name: PRESETS[id].name, cols: PRESETS[id].cols, rows: PRESETS[id].rows }));
fs.writeFileSync(path.join(outDir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
console.log(process.argv.includes('--check') ? (mismatch ? 'CHECK FAILED' : 'CHECK OK: 4 preset JSON match presets.js') : 'catalog written');
process.exit(mismatch ? 1 : 0);

