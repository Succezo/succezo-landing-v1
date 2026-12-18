const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { spawnSync } = require('node:child_process');

async function exercise(server) {
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  const health = await (await fetch(base + '/health')).json();
  assert.equal(health.database, 'connected');
  console.log('Startup health', health.status, 'failed modules', health.failedModules);
  const admin = { email: process.env.BOOTSTRAP_ADMIN_EMAIL, password: process.env.BOOTSTRAP_ADMIN_PASSWORD };
  const viewer = { ...admin, email: 'viewer@example.test', role: 'viewer' };
  async function request(route, body, token, expected) {
    const response = await fetch(base + route, {
      method: body ? 'POST' : 'GET',
      headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) },
      body: JSON.stringify(body)
    });
    assert.equal(response.status, expected, route + ' returned ' + response.status);
    return response.json();
  }
  const { token } = await request('/auth/login', admin, null, 200);
  assert.ok(token);
  await request('/auth/me', undefined, token, 200);
  await request('/auth/register', viewer, token, 201);
  await request('/auth/register', viewer, token, 409);
  await request('/setup', viewer, null, 403);
  const session = await request('/auth/login', viewer, null, 200);
  await request('/auth/register', admin, session.token, 403);
  await request('/auth/login', { ...admin, password: 'wrong' }, null, 401);
  console.log('Authentication checks passed');
  if (process.env.REQUIRE_HEALTHY === '1') assert.equal(health.status, 'ok');
}

if (require.main === module) {
  const root = path.resolve(__dirname, '..');
  const temp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'landing-test-'));
  try {
    const cwd = path.join(temp, 'backend');
    fs.cpSync(root, cwd, { recursive: true, filter(file) {
      if (fs.lstatSync(file).isSymbolicLink()) return false;
      if (fs.statSync(file).isDirectory()) return !/^(node_modules|data|logs|backups|uploads|\.git)$/.test(path.basename(file));
      return /\.(js|cjs|json|sql)$/.test(file);
    } });
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
      /^(path|systemroot|windir|comspec|REQUIRE_HEALTHY)$/i.test(key)));
    Object.assign(env, {
      REQUIRE_HEALTHY: process.argv.includes('--strict') ? '1' : '0',
      TEMP: temp, TMP: temp, TMPDIR: temp, NODE_ENV: 'test', PORT: '0',
      NODE_PATH: [root, path.dirname(root)].map(dir => path.join(dir, 'node_modules')).join(path.delimiter),
      BOOTSTRAP_ADMIN_EMAIL: 'flow-test@example.test', BOOTSTRAP_ADMIN_PASSWORD: randomBytes(20).toString('hex'),
      JWT_SECRET: randomBytes(32).toString('hex')
    });
    const child = spawnSync(process.execPath, ['-e', `
      const http = require('node:http');
      const listen = http.Server.prototype.listen;
      http.Server.prototype.listen = function () {
        this.once('listening', () => require('./tests/startup.cjs')(this)
          .then(() => process.exit(0), error => { console.error(error); process.exit(1); }));
        return listen.call(this, 0, '127.0.0.1');
      };
      require('./server.js');
    `], { cwd, env, timeout: 30000, encoding: 'utf8' });
    console.log(child.stdout.split(/\r?\n/).filter(line => /^(Startup health|Authentication checks)/.test(line)).join('\n'));
    if (child.error) throw child.error;
    if (child.status !== 0) throw new Error(child.stderr.slice(-1500));
  } finally {
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 3 });
  }
}
module.exports = exercise;
