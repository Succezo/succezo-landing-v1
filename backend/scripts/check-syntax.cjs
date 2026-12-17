const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

let checked = 0;
let failures = 0;
function check(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (['node_modules', 'data', 'uploads', 'backups', 'dist'].includes(entry.name)) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) check(file);
    else if (/\.(js|cjs)$/.test(entry.name)) {
      const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
      checked++;
      if (result.status !== 0) {
        failures++;
        console.error(result.stderr || result.error?.message || file);
      }
    }
  }
}
check(path.resolve(__dirname, '..'));
console.log(`${checked} JavaScript files checked, ${failures} failures`);
process.exitCode = failures ? 1 : 0;
