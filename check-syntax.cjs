const fs = require('fs');
const path = require('path');
const files = [
  'frontend/src/components-inventory-warehouse.jsx',
  'frontend/src/components-pos-system.jsx',
  'frontend/src/components-sales-marketing.jsx',
  'frontend/src/components-onboarding.jsx',
  'frontend/src/components-crm-system.jsx',
  'frontend/src/components-landing-page.jsx',
  'frontend/src/components-integrations.jsx',
  'frontend/src/App.jsx',
];
for (const f of files) {
  try {
    const c = fs.readFileSync(f, 'utf8');
    const open = (c.match(/\{/g)||[]).length;
    const close = (c.match(/\}/g)||[]).length;
    const parensOpen = (c.match(/\(/g)||[]).length;
    const parensClose = (c.match(/\)/g)||[]).length;
    const ok = open === close && parensOpen === parensClose && c.includes('export default');
    console.log((ok ? '✅ OK' : '❌ FAIL') + ' ' + path.basename(f) + ' (' + c.split('\n').length + ' lines)');
    if (!ok) {
      console.log('   braces: ' + open + '/' + close + ' parens: ' + parensOpen + '/' + parensClose);
    }
  } catch(e) {
    console.log('❌ MISSING ' + path.basename(f));
  }
}
