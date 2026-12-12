'use strict';

const { getSiteData } = require('../lib/db');
const { DEFAULT_SETTINGS, DEMO_UGC } = require('../lib/defaults');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }
  try {
    const data = await getSiteData();
    res.status(200).json({ ok: true, ...data });
  } catch (err) {
    // Public site must never crash because the database is unavailable.
    console.error('site data fallback:', err.message);
    res.status(200).json({
      ok: true,
      settings: { ...DEFAULT_SETTINGS },
      ugc: DEMO_UGC.map((item, i) => ({ id: i + 1, ...item })),
      databaseConfigured: false,
      warning: 'Database unavailable; showing defaults.',
    });
  }
};
