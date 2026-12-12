'use strict';

const { DEFAULT_SETTINGS, DEMO_UGC } = require('./defaults');
const { validateSettings, validateUgc, hasPreviewSchema } = require('./validate');

let pool = null;
let schemaReady = null;

function hasDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

function getPool() {
  if (!hasDatabase()) return null;
  if (!pool) {
    // Lazy require so static/local checks without dependencies still load.
    const { Pool } = require('pg');
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL)
        ? false
        : { rejectUnauthorized: false },
      max: 3,
    });
  }
  return pool;
}

async function query(text, params) {
  const p = getPool();
  if (!p) throw new Error('DATABASE_URL is not set');
  return p.query(text, params);
}

async function ensureSchema() {
  if (!hasDatabase()) return false;
  if (!schemaReady) {
    schemaReady = (async () => {
      await query(`
        CREATE TABLE IF NOT EXISTS site_settings (
          id INTEGER PRIMARY KEY,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS ugc_items (
          id BIGSERIAL PRIMARY KEY,
          title TEXT NOT NULL,
          category TEXT NOT NULL DEFAULT 'UGC',
          hook TEXT NOT NULL DEFAULT '',
          video_url TEXT NOT NULL DEFAULT '',
          thumbnail_url TEXT NOT NULL DEFAULT '',
          sort_order INTEGER NOT NULL DEFAULT 0,
          visible BOOLEAN NOT NULL DEFAULT true,
          demo BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS admin_auth (
          id INTEGER PRIMARY KEY,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS admin_sessions (
          token_hash TEXT PRIMARY KEY,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);
      await query(
        `INSERT INTO site_settings (id, data) VALUES (1, $1::jsonb)
         ON CONFLICT (id) DO NOTHING`,
        [JSON.stringify(DEFAULT_SETTINGS)]
      );
      const count = await query('SELECT COUNT(*)::int AS n FROM ugc_items');
      if (count.rows[0].n === 0) {
        for (const item of DEMO_UGC) {
          await query(
            `INSERT INTO ugc_items (title, category, hook, video_url, thumbnail_url, sort_order, visible, demo)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [item.title, item.category, item.hook, item.videoUrl, item.thumbnailUrl, item.sortOrder, item.visible, item.demo]
          );
        }
      }
      // Migration: an earlier deploy seeded a reduced schema with rewritten
      // copy (the wrong design). Replace it with the exact preview content.
      const stored = await query('SELECT data FROM site_settings WHERE id = 1');
      if (stored.rows[0] && !hasPreviewSchema(stored.rows[0].data)) {
        await query(
          'UPDATE site_settings SET data = $1::jsonb, updated_at = now() WHERE id = 1',
          [JSON.stringify(DEFAULT_SETTINGS)]
        );
        const items = await query('SELECT id, title, video_url FROM ugc_items');
        const oldDemoTitles = new Set([
          'Skincare routine demo', 'Fashion fit check', 'Gadget problem-solver',
          'Food first bite', 'App walkthrough', 'Fitness habit demo',
        ]);
        const onlyOldDemos =
          items.rows.length > 0 &&
          items.rows.every((r) => oldDemoTitles.has(r.title) && !r.video_url);
        if (onlyOldDemos) {
          await query('DELETE FROM ugc_items');
          for (const item of DEMO_UGC) {
            await query(
              `INSERT INTO ugc_items (title, category, hook, video_url, thumbnail_url, sort_order, visible, demo)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
              [item.title, item.category, item.hook, item.videoUrl, item.thumbnailUrl, item.sortOrder, item.visible, item.demo]
            );
          }
        }
      }
      return true;
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}

function mapUgc(row) {
  return {
    id: Number(row.id),
    title: row.title,
    category: row.category,
    hook: row.hook,
    videoUrl: row.video_url,
    thumbnailUrl: row.thumbnail_url,
    sortOrder: row.sort_order,
    visible: row.visible,
    demo: row.demo,
  };
}

async function getSiteData({ includeHidden = false } = {}) {
  if (!hasDatabase()) {
    return {
      settings: { ...DEFAULT_SETTINGS },
      ugc: DEMO_UGC.map((item, i) => ({ id: i + 1, ...item })),
      databaseConfigured: false,
    };
  }
  await ensureSchema();
  const settingsRes = await query('SELECT data FROM site_settings WHERE id = 1');
  const storedSettings = settingsRes.rows[0] ? settingsRes.rows[0].data : null;
  const settings = hasPreviewSchema(storedSettings)
    ? validateSettings({ ...DEFAULT_SETTINGS, ...storedSettings })
    : { ...DEFAULT_SETTINGS };
  const ugcRes = await query(
    `SELECT * FROM ugc_items ${includeHidden ? '' : 'WHERE visible = true'}
     ORDER BY sort_order ASC, id ASC`
  );
  return { settings, ugc: ugcRes.rows.map(mapUgc), databaseConfigured: true };
}

async function saveSettings(settings) {
  await ensureSchema();
  const clean = validateSettings(settings);
  await query(
    `INSERT INTO site_settings (id, data, updated_at) VALUES (1, $1::jsonb, now())
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [JSON.stringify(clean)]
  );
  return clean;
}

async function upsertUgc(rawItem) {
  await ensureSchema();
  const item = validateUgc(rawItem);
  let sortOrder = 0;
  if (!item.id) {
    const max = await query('SELECT COALESCE(MAX(sort_order), -1)::int AS m FROM ugc_items');
    sortOrder = max.rows[0].m + 1;
  }
  const values = [
    item.title,
    item.category,
    item.hook,
    item.videoUrl,
    item.thumbnailUrl,
    item.visible,
    !item.videoUrl, // demo concept slot until a real video link is added
  ];
  if (item.id) {
    const res = await query(
      `UPDATE ugc_items SET title=$1, category=$2, hook=$3, video_url=$4,
       thumbnail_url=$5, visible=$6, demo=$7, updated_at=now()
       WHERE id=$8 RETURNING *`,
      [...values, item.id]
    );
    if (!res.rows[0]) throw new Error('UGC item not found');
    return mapUgc(res.rows[0]);
  }
  const res = await query(
    `INSERT INTO ugc_items (title, category, hook, video_url, thumbnail_url, sort_order, visible, demo)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [item.title, item.category, item.hook, item.videoUrl, item.thumbnailUrl, sortOrder, item.visible, !item.videoUrl]
  );
  return mapUgc(res.rows[0]);
}

async function deleteUgc(id) {
  await ensureSchema();
  await query('DELETE FROM ugc_items WHERE id = $1', [Number(id)]);
}

async function reorderUgc(ids) {
  await ensureSchema();
  for (let i = 0; i < ids.length; i += 1) {
    await query('UPDATE ugc_items SET sort_order=$1, updated_at=now() WHERE id=$2', [i, Number(ids[i])]);
  }
}

module.exports = {
  hasDatabase,
  query,
  ensureSchema,
  getSiteData,
  saveSettings,
  upsertUgc,
  deleteUgc,
  reorderUgc,
};
