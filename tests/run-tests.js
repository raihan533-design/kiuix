'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

delete process.env.DATABASE_URL;
delete process.env.SETUP_TOKEN;
delete process.env.SESSION_SECRET;

const root = path.join(__dirname, '..');
const { DEFAULT_SETTINGS, DEMO_UGC } = require('../lib/defaults');
const auth = require('../lib/auth');
const siteHandler = require('../api/site');
const adminHandler = require('../api/admin');

function mockRes() {
  return {
    statusCode: 200, body: null, headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

(async () => {
  // Defaults match the approved brief.
  assert.strictEqual(DEMO_UGC.length, 6);
  assert.ok(DEMO_UGC.every((x) => x.demo));
  assert.strictEqual(DEFAULT_SETTINGS.email, 'hello@kiuix.shop');
  assert.ok(!JSON.stringify(DEFAULT_SETTINGS).toLowerCase().includes('inbox for price'));

  // Password hashing.
  const hash = auth.hashPassword('correct horse battery');
  assert.ok(hash.startsWith('scrypt:'));
  assert.ok(auth.verifyPassword('correct horse battery', hash));
  assert.ok(!auth.verifyPassword('wrong password', hash));

  // Setup is refused without database / setup token (public visitor cannot claim admin).
  const setup = await auth.setupAdminPassword('longenoughpassword', 'anything');
  assert.strictEqual(setup.ok, false);

  // Public API falls back to defaults with no database.
  let res = mockRes();
  await siteHandler({ method: 'GET', headers: {} }, res);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body.databaseConfigured, false);
  assert.strictEqual(res.body.ugc.length, 6);

  // Admin status reports setup needed; writes are rejected when not logged in.
  res = mockRes();
  await adminHandler({ method: 'GET', headers: {} }, res);
  assert.strictEqual(res.body.databaseConfigured, false);
  assert.ok(res.body.setupNeeded.includes('DATABASE_URL'));

  res = mockRes();
  await adminHandler({ method: 'POST', headers: {}, body: { action: 'saveSettings', settings: {} } }, res);
  assert.strictEqual(res.statusCode, 401);

  res = mockRes();
  await adminHandler({ method: 'POST', headers: {}, body: { action: 'login', password: 'x' } }, res);
  assert.strictEqual(res.statusCode, 503);

  // Static assets and mobile rules exist; no visible admin entry in nav/footer markup.
  for (const f of ['index.html', 'styles.css', 'app.js', 'assets/hero.mp4', 'assets/hero-poster.jpg', 'assets/founder.jpg', 'vercel.json', 'README.md']) {
    assert.ok(fs.existsSync(path.join(root, f)), `missing ${f}`);
  }
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const nav = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
  assert.ok(!/admin/i.test(nav), 'admin must not appear in public nav');
  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.ok(css.includes('.ugc-grid{grid-template-columns:1fr'), 'mobile UGC must be 1 per row');
  assert.ok(css.includes('width:min(300px,100%)'), 'mobile UGC card max 300px centred');
  assert.ok(css.includes('min-height:46px'), 'chunky tap targets');

  console.log('All tests passed.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
