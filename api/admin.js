'use strict';

const { getSiteData, saveSettings, upsertUgc, deleteUgc, reorderUgc } = require('../lib/db');
const auth = require('../lib/auth');

function send(res, status, body) {
  res.status(status).json(body);
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') {
      const status = await auth.adminStatus(req);
      if (!status.loggedIn) {
        send(res, 200, { ok: true, ...status });
        return;
      }
      const data = await getSiteData({ includeHidden: true });
      send(res, 200, { ok: true, ...status, ...data });
      return;
    }

    if (req.method !== 'POST') {
      send(res, 405, { ok: false, error: 'Method not allowed' });
      return;
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const action = body.action;

    if (action === 'setup') {
      const result = await auth.setupAdminPassword(body.password, body.setupToken);
      if (!result.ok) { send(res, result.status || 400, result); return; }
      const loginResult = await auth.login(body.password, res);
      send(res, loginResult.ok ? 200 : (loginResult.status || 400), loginResult);
      return;
    }

    if (action === 'login') {
      const result = await auth.login(body.password, res);
      send(res, result.ok ? 200 : (result.status || 401), result);
      return;
    }

    if (action === 'changePassword') {
      if (!(await auth.requireAdmin(req))) {
        send(res, 401, { ok: false, error: 'Please log in to the admin panel first.' });
        return;
      }
      const result = await auth.changePassword(body.currentPassword, body.newPassword);
      send(res, result.ok ? 200 : (result.status || 400), result);
      return;
    }

    if (action === 'logout') {
      await auth.logout(req, res);
      send(res, 200, { ok: true });
      return;
    }

    // Every write below requires a valid server-side session.
    if (!(await auth.requireAdmin(req))) {
      send(res, 401, { ok: false, error: 'Please log in to the admin panel first.' });
      return;
    }

    if (action === 'saveSettings') {
      try {
        const settings = await saveSettings(body.settings || {});
        send(res, 200, { ok: true, settings });
      } catch (err) {
        send(res, 400, { ok: false, error: err.message });
      }
      return;
    }
    if (action === 'saveUgc') {
      try {
        const item = await upsertUgc(body.item || {});
        send(res, 200, { ok: true, item, id: item.id });
      } catch (err) {
        send(res, 400, { ok: false, error: err.message });
      }
      return;
    }
    if (action === 'deleteUgc') {
      await deleteUgc(body.id);
      send(res, 200, { ok: true });
      return;
    }
    if (action === 'reorderUgc') {
      await reorderUgc(Array.isArray(body.ids) ? body.ids : []);
      send(res, 200, { ok: true });
      return;
    }

    send(res, 400, { ok: false, error: 'Unknown action' });
  } catch (err) {
    console.error('admin api error:', err);
    send(res, 500, { ok: false, error: 'Something went wrong. Check DATABASE_URL and try again.' });
  }
};
