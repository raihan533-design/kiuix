'use strict';

const assert = require('assert');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

delete process.env.DATABASE_URL;
delete process.env.SETUP_TOKEN;
delete process.env.SESSION_SECRET;

const root = path.join(__dirname, '..');
execFileSync(process.execPath, [path.join(root, 'scripts/build-assets.js')], { stdio: 'pipe' });

const { DEFAULT_SETTINGS, DEMO_UGC } = require('../lib/defaults');
const { validateSettings, validateUgc, hasPreviewSchema } = require('../lib/validate');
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
  // Exact approved-preview copy (kiuix-agency-website), not a rewrite.
  assert.strictEqual(DEFAULT_SETTINGS.heroEyebrow, 'AI automation · UGC ads · Worldwide');
  assert.strictEqual(DEFAULT_SETTINGS.heroHeadline, 'Content that sells. Systems that never sleep.');
  assert.strictEqual(
    DEFAULT_SETTINGS.heroSubtext,
    'kiuix builds AI automation and UGC ad creative for brands anywhere in the world — fast replies, followed-up leads, and short-form ads made to stop the scroll.'
  );
  assert.strictEqual(DEFAULT_SETTINGS.heroCtaText, 'Start on WhatsApp');
  assert.strictEqual(DEFAULT_SETTINGS.heroSecondaryText, 'See UGC ads');
  assert.strictEqual(DEFAULT_SETTINGS.automationTitle, 'AI automation');
  assert.strictEqual(DEFAULT_SETTINGS.ugcTitle, 'UGC ads');
  assert.strictEqual(DEFAULT_SETTINGS.collectionTitle, 'UGC ad collection');
  assert.strictEqual(DEFAULT_SETTINGS.founderName, 'Tanzil Ahammad');
  assert.strictEqual(DEFAULT_SETTINGS.founderRole, 'Founder, kiuix');
  assert.ok(DEFAULT_SETTINGS.founderBio.startsWith('I started kiuix to give growing brands'));
  assert.strictEqual(DEFAULT_SETTINGS.contactTitle, "Tell us what you sell. We'll show you the angle.");
  assert.strictEqual(DEFAULT_SETTINGS.footerText, 'kiuix — AI automation & UGC ads, worldwide.');
  assert.strictEqual(DEFAULT_SETTINGS.email, 'hello@kiuix.shop');
  assert.strictEqual(DEFAULT_SETTINGS.whatsappUrl, 'https://wa.me/8801643684240');
  assert.strictEqual(DEFAULT_SETTINGS.instagramHandle, '@kiui_x');
  assert.strictEqual(DEFAULT_SETTINGS.automationServices.length, 4);
  assert.strictEqual(DEFAULT_SETTINGS.ugcServices.length, 3);
  assert.ok(!('services' in DEFAULT_SETTINGS), 'old reduced schema must be gone');
  assert.ok(hasPreviewSchema(DEFAULT_SETTINGS));
  assert.ok(!hasPreviewSchema({ services: [] }), 'old schema must trigger migration');
  assert.ok(!JSON.stringify(DEFAULT_SETTINGS).toLowerCase().includes('inbox for price'));

  // Exact 6 demo concepts from the preview.
  assert.deepStrictEqual(
    DEMO_UGC.map((x) => [x.title, x.category, x.hook]),
    [
      ['Skincare routine concept', 'Beauty & skincare', '“I stopped layering five products after this…”'],
      ['Outfit check concept', 'Fashion', '“Three ways I wear this one piece…”'],
      ['Gadget demo concept', 'Gadget', '“Watch what happens when I press this…”'],
      ['Taste-test concept', 'Food', '“Rating this until I find a 10/10…”'],
      ['App walkthrough concept', 'App', '“This app replaced three subscriptions…”'],
      ['Home workout concept', 'Fitness', '“Day 1 of fixing my posture at home…”'],
    ]
  );

  // Full-schema validation mirrors the preview.
  const roundTrip = validateSettings(DEFAULT_SETTINGS);
  assert.deepStrictEqual(roundTrip, DEFAULT_SETTINGS);
  assert.throws(() => validateSettings({ ...DEFAULT_SETTINGS, heroHeadline: '' }));
  assert.throws(() => validateSettings({ ...DEFAULT_SETTINGS, heroCtaLink: 'javascript:alert(1)' }));
  assert.throws(() => validateUgc({ title: '', category: 'Food' }));
  assert.strictEqual(validateUgc({ id: null, title: 'T', category: 'Food' }).visible, true);

  // Password hashing (scrypt).
  const hash = auth.hashPassword('correct horse battery');
  assert.ok(hash.startsWith('scrypt:'));
  assert.ok(auth.verifyPassword('correct horse battery', hash));
  assert.ok(!auth.verifyPassword('wrong password', hash));

  // Setup refused without database / setup token: public visitor cannot claim admin.
  const setup = await auth.setupAdminPassword('longenoughpassword', 'anything');
  assert.strictEqual(setup.ok, false);

  // Public API falls back to exact defaults with no database.
  let res = mockRes();
  await siteHandler({ method: 'GET', headers: {} }, res);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res.body.databaseConfigured, false);
  assert.strictEqual(res.body.settings.heroHeadline, 'Content that sells. Systems that never sleep.');
  assert.strictEqual(res.body.ugc.length, 6);
  assert.strictEqual(res.body.ugc[0].category, 'Beauty & skincare');

  // Admin status reports setup needed; writes rejected when not logged in.
  res = mockRes();
  await adminHandler({ method: 'GET', headers: {} }, res);
  assert.strictEqual(res.body.databaseConfigured, false);
  assert.strictEqual(res.body.authed, false);
  assert.ok(res.body.setupNeeded.includes('DATABASE_URL'));

  for (const action of ['saveSettings', 'saveUgc', 'deleteUgc', 'reorderUgc', 'changePassword']) {
    res = mockRes();
    await adminHandler({ method: 'POST', headers: {}, body: { action } }, res);
    assert.strictEqual(res.statusCode, 401, `${action} must require auth`);
  }

  res = mockRes();
  await adminHandler({ method: 'POST', headers: {}, body: { action: 'login', password: 'x' } }, res);
  assert.strictEqual(res.statusCode, 503);

  // Files + assets + preview structure/mobile rules.
  for (const f of [
    'index.html', 'vite.config.ts', 'tsconfig.json', 'vercel.json', 'README.md',
    'src/App.tsx', 'src/Admin.tsx', 'src/api.ts', 'src/types.ts', 'src/theme.css', 'src/video.ts',
    'public/assets/hero.mp4', 'public/assets/hero-poster.jpg', 'public/assets/founder.jpg',
    'assets-src/hero.mp4.b64', 'assets-src/hero-poster.jpg.b64', 'assets-src/founder.jpg.b64',
  ]) {
    assert.ok(fs.existsSync(path.join(root, f)), `missing ${f}`);
  }
  const app = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  const header = app.slice(app.indexOf('<header'), app.indexOf('</header>'));
  assert.ok(!/admin/i.test(header), 'admin must not appear in public nav');
  assert.ok(header.includes('kiuix<span'), 'kiuix. wordmark');
  assert.ok(header.includes('UGC ads') && header.includes('Contact'), 'preview nav pills');
  assert.ok(app.includes('grid-cols-1 justify-items-center'), 'mobile UGC 1 per row');
  assert.ok(app.includes('max-w-[300px]'), 'mobile UGC card max 300px centred');
  assert.ok(app.includes('min-h-11'), 'chunky min-44px filter pills');
  assert.ok(app.includes('Send your link') && app.includes('We build the angle') && app.includes('Launch & follow up'));
  const admin = fs.readFileSync(path.join(root, 'src/Admin.tsx'), 'utf8');
  assert.ok(admin.includes('Setup token'), 'first setup requires SETUP_TOKEN');
  assert.ok(!admin.includes('localStorage'), 'session is HttpOnly cookie, not localStorage');
  const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  assert.strictEqual(vercel.framework, 'vite');
  assert.strictEqual(vercel.outputDirectory, 'dist');

  console.log('All tests passed.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
