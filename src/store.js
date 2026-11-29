/*
  Tiny JSON document store.
  One file (data/db.json), written atomically (temp file + rename) with a
  rolling backup (db.json.bak). Fine for a company website with a handful of
  editors; swap this module for a real database if traffic ever demands it.
*/
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from './config.js';

const FILE = path.join(config.dataDir, 'db.json');
let db = null;

export const newId = () => crypto.randomUUID();
export const now = () => new Date().toISOString();

export function ensureDirs() {
  for (const d of ['', 'uploads/public', 'uploads/private']) {
    fs.mkdirSync(path.join(config.dataDir, d), { recursive: true, mode: 0o750 });
  }
}

export function loadStore(seed) {
  ensureDirs();
  if (fs.existsSync(FILE)) {
    db = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } else {
    db = seed();
    save();
  }
  // make sure newer collections exist after upgrades
  const fresh = seed();
  db.collections ||= {};
  for (const k of Object.keys(fresh.collections)) db.collections[k] ||= [];
  db.settings = { ...fresh.settings, ...(db.settings || {}) };
  for (const k of ['users', 'media', 'audit']) db[k] ||= [];
  db.submissions ||= {};
  for (const k of Object.keys(fresh.submissions)) db.submissions[k] ||= [];
  upgrade(fresh);
  save();
  return db;
}

/*
  Content upgrades for sites that already have a db.json. Each step only fills
  fields that are still empty or still hold the old default, so nothing an
  editor has changed is overwritten.
*/
const CONTENT_VERSION = 2;
const OLD_DEFAULTS = new Set(['', '/agro-waste-plants.jpg', '/t5.jpeg', '/t1.jpeg', '/dairy-plants-waste.jpg', '/ns-max-solvent.jpg', '/partner3.jpg', '/partner4.jpg', '/partner5.jpg', '/partner7.jpg', '/partner8.jpg', '/partner9.jpg']);
const KEY = { news: 'title', partners: 'name', utilisation: 'title', projects: 'title', articles: 'slug', team: 'name' };
const FIELDS = { news: ['image'], partners: ['logo', 'info'], utilisation: ['image'], projects: ['image'], articles: ['image'], team: ['photo'] };

function upgrade(fresh) {
  if ((db.contentVersion || 1) >= CONTENT_VERSION) return;
  for (const [col, key] of Object.entries(KEY)) {
    for (const def of fresh.collections[col] || []) {
      const rec = (db.collections[col] || []).find((d) => d[key] === def[key]);
      if (!rec) continue;
      for (const f of FIELDS[col]) {
        const cur = rec[f] ?? '';
        if (def[f] && cur !== def[f] && OLD_DEFAULTS.has(cur)) {
          rec[f] = def[f];
          rec.updatedAt = now();
        }
      }
    }
  }
  db.contentVersion = CONTENT_VERSION;
}

export function save() {
  const tmp = `${FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 1), { mode: 0o640 });
  if (fs.existsSync(FILE)) fs.copyFileSync(FILE, `${FILE}.bak`);
  fs.renameSync(tmp, FILE);
}

export const getDb = () => db;

/* ---------- collection helpers ---------- */
export const list = (col) => db.collections[col] || [];
export const find = (col, id) => list(col).find((d) => d.id === id);

export function insert(col, doc) {
  const arr = list(col);
  const order = arr.reduce((m, d) => Math.max(m, d.order ?? 0), 0) + 1;
  const rec = { id: newId(), order, ...doc, createdAt: now(), updatedAt: now() };
  arr.push(rec);
  db.collections[col] = arr;
  save();
  return rec;
}

export function update(col, id, patch) {
  const rec = find(col, id);
  if (!rec) return null;
  Object.assign(rec, patch, { id, updatedAt: now() });
  save();
  return rec;
}

export function remove(col, id) {
  const arr = list(col);
  const i = arr.findIndex((d) => d.id === id);
  if (i === -1) return false;
  arr.splice(i, 1);
  save();
  return true;
}

export function reorder(col, ids) {
  const arr = list(col);
  ids.forEach((id, i) => {
    const rec = arr.find((d) => d.id === id);
    if (rec) rec.order = i + 1;
  });
  save();
}

/* ---------- audit log ---------- */
export function audit(user, action, detail = '', ip = '') {
  db.audit.unshift({ id: newId(), at: now(), user: user?.email || 'system', action, detail: String(detail).slice(0, 300), ip });
  if (db.audit.length > 1000) db.audit.length = 1000;
  save();
}
