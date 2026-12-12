'use strict';

const crypto = require('crypto');
const { query, ensureSchema, hasDatabase } = require('./db');

const COOKIE_NAME = 'kiuix_admin_session';
const SESSION_DAYS = 30;

function timingSafeEqualString(a, b) {
  const ba = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  if (ba.length !== bb.length || ba.length === 0) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const expected = Buffer.from(parts[2], 'hex');
  const actual = crypto.scryptSync(String(password), parts[1], 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function sessionTokenHash(token) {
  const secret = process.env.SESSION_SECRET || '';
  return crypto.createHmac('sha256', secret).update(String(token)).digest('hex');
}

function parseCookies(req) {
  const header = (req.headers && req.headers.cookie) || '';
  const out = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  });
  return out;
}

function setSessionCookie(res, token) {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  res.setHeader('Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`);
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
}

async function getAdminAuth() {
  await ensureSchema();
  const res = await query('SELECT password_hash FROM admin_auth WHERE id = 1');
  return res.rows[0] || null;
}

async function setupAdminPassword(password, setupToken) {
  if (!hasDatabase()) return { ok: false, status: 503, error: 'Database is not configured yet. Add DATABASE_URL in Vercel, then redeploy.' };
  if (!process.env.SETUP_TOKEN) return { ok: false, status: 503, error: 'SETUP_TOKEN is not configured yet. Add it in Vercel environment variables, then redeploy.' };
  if (!process.env.SESSION_SECRET) return { ok: false, status: 503, error: 'SESSION_SECRET is not configured yet. Add it in Vercel environment variables, then redeploy.' };
  if (!timingSafeEqualString(setupToken, process.env.SETUP_TOKEN)) {
    return { ok: false, status: 403, error: 'Setup token is incorrect.' };
  }
  if (String(password || '').length < 6) {
    return { ok: false, status: 400, error: 'Password must be at least 6 characters.' };
  }
  const existing = await getAdminAuth();
  if (existing) return { ok: false, status: 409, error: 'A password is already set. Please log in instead.' };
  await query('INSERT INTO admin_auth (id, password_hash) VALUES (1, $1)', [hashPassword(password)]);
  return { ok: true };
}

async function createSession(res) {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await query(
    'INSERT INTO admin_sessions (token_hash, expires_at) VALUES ($1, $2)',
    [sessionTokenHash(token), expires.toISOString()]
  );
  setSessionCookie(res, token);
}

async function login(password, res) {
  if (!hasDatabase() || !process.env.SESSION_SECRET) {
    return { ok: false, status: 503, error: 'Admin is not configured yet. DATABASE_URL and SESSION_SECRET are required.' };
  }
  const auth = await getAdminAuth();
  if (!auth) return { ok: false, status: 409, error: 'No password set yet. Set one first.' };
  if (!verifyPassword(password, auth.password_hash)) {
    return { ok: false, status: 401, error: 'Wrong password. Try again.' };
  }
  await createSession(res);
  return { ok: true };
}

async function changePassword(currentPassword, newPassword) {
  if (!hasDatabase() || !process.env.SESSION_SECRET) {
    return { ok: false, status: 503, error: 'Admin is not configured yet. DATABASE_URL and SESSION_SECRET are required.' };
  }
  if (String(newPassword || '').length < 6) {
    return { ok: false, status: 400, error: 'Password must be at least 6 characters.' };
  }
  const auth = await getAdminAuth();
  if (!auth) return { ok: false, status: 409, error: 'No password set yet.' };
  if (!verifyPassword(currentPassword, auth.password_hash)) {
    return { ok: false, status: 401, error: 'Current password is wrong.' };
  }
  await query('UPDATE admin_auth SET password_hash = $1 WHERE id = 1', [hashPassword(newPassword)]);
  return { ok: true };
}

async function requireAdmin(req) {
  if (!hasDatabase() || !process.env.SESSION_SECRET) return false;
  const token = parseCookies(req)[COOKIE_NAME];
  if (!token) return false;
  await ensureSchema();
  const res = await query(
    'SELECT token_hash FROM admin_sessions WHERE token_hash = $1 AND expires_at > now()',
    [sessionTokenHash(token)]
  );
  return Boolean(res.rows[0]);
}

async function logout(req, res) {
  const token = parseCookies(req)[COOKIE_NAME];
  if (token && hasDatabase() && process.env.SESSION_SECRET) {
    try {
      await ensureSchema();
      await query('DELETE FROM admin_sessions WHERE token_hash = $1', [sessionTokenHash(token)]);
    } catch (_) { /* cookie is cleared regardless */ }
  }
  clearSessionCookie(res);
}

async function adminStatus(req) {
  if (!hasDatabase()) {
    return { databaseConfigured: false, passwordSet: false, authed: false, loggedIn: false,
      setupNeeded: 'Add DATABASE_URL, SETUP_TOKEN and SESSION_SECRET in Vercel, then redeploy.' };
  }
  const auth = await getAdminAuth();
  const authed = await requireAdmin(req);
  return {
    databaseConfigured: true,
    passwordSet: Boolean(auth),
    authed,
    loggedIn: authed,
    setupTokenConfigured: Boolean(process.env.SETUP_TOKEN),
    sessionSecretConfigured: Boolean(process.env.SESSION_SECRET),
  };
}

module.exports = {
  hashPassword,
  verifyPassword,
  timingSafeEqualString,
  setupAdminPassword,
  login,
  changePassword,
  logout,
  requireAdmin,
  adminStatus,
};
