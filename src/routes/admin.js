import fs from 'node:fs';
import express from 'express';
import { audit, find, getDb, insert, list, newId, now, remove, reorder, save, update } from '../store.js';
import { COLLECTIONS, SETTINGS_SCHEMA, settingsFields, slugify, validate } from '../schemas.js';
import { destroyUserSessions, hashPassword, login, logout, me, passwordProblem, publicUser, requireAuth } from '../auth.js';
import { deleteMedia, memoryUpload, privatePath, saveMedia, single } from '../uploads.js';
import { rateLimit } from '../security.js';
import { mailReady } from '../mail.js';
import { config } from '../config.js';

export const adminApi = express.Router();
const ip = (req) => req.ip;
const bad = (res, message, status = 400) => res.status(status).json({ success: false, message });
const safe = (fn) => (req, res, next) => {
  try {
    const out = fn(req, res, next);
    if (out && typeof out.catch === 'function') out.catch(next);
  } catch (e) {
    next(e);
  }
};

/* ---------------- auth ---------------- */
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: 'Too many sign-in attempts. Try again later.' });
adminApi.post('/auth/login', loginLimit, safe(login));
adminApi.get('/auth/me', me);

adminApi.use(requireAuth);
adminApi.use(rateLimit({ windowMs: 60 * 1000, max: 300 }));

adminApi.post('/auth/logout', logout);
adminApi.post(
  '/auth/password',
  safe(async (req, res) => {
    const bcrypt = (await import('bcryptjs')).default;
    const { current, next } = req.body || {};
    if (!(await bcrypt.compare(String(current || ''), req.user.passwordHash))) return bad(res, 'Your current password is incorrect.');
    const problem = passwordProblem(next);
    if (problem) return bad(res, problem);
    req.user.passwordHash = await hashPassword(next);
    save();
    destroyUserSessions(req.user.id, req.sid);
    audit(req.user, 'password.changed', '', ip(req));
    return res.json({ success: true });
  }),
);

/* ---------------- schema + dashboard ---------------- */
adminApi.get('/schema', (req, res) => res.json({ collections: COLLECTIONS, settings: SETTINGS_SCHEMA }));

adminApi.get('/stats', (req, res) => {
  const db = getDb();
  const counts = Object.fromEntries(Object.keys(COLLECTIONS).map((k) => [k, list(k).length]));
  const inbox = Object.fromEntries(Object.entries(db.submissions).map(([k, v]) => [k, { total: v.length, new: v.filter((s) => s.status === 'new').length }]));
  const recent = Object.entries(db.submissions)
    .flatMap(([type, v]) => v.slice(0, 5).map((s) => ({ type, id: s.id, createdAt: s.createdAt, status: s.status, title: s.company || s.name || s.email })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8);
  res.json({ counts, inbox, recent, media: db.media.length, mailConfigured: mailReady, siteUrl: config.siteUrl, activity: db.audit.slice(0, 6) });
});

/* ---------------- collections CRUD ---------------- */
function colOr404(req, res) {
  const schema = COLLECTIONS[req.params.col];
  if (!schema) {
    bad(res, 'Unknown collection.', 404);
    return null;
  }
  return schema;
}

function uniqueSlug(col, slug, id) {
  let s = slug || newId().slice(0, 8);
  let n = 2;
  while (list(col).some((d) => d.slug === s && d.id !== id)) s = `${slug}-${n++}`;
  return s;
}

function prepare(col, schema, data, id) {
  const slugField = schema.fields.find((f) => f.type === 'slug');
  if (slugField && (data[slugField.name] !== undefined || !id)) {
    data[slugField.name] = uniqueSlug(col, data[slugField.name] || slugify(data[slugField.from]), id);
  }
  return data;
}

adminApi.get('/collections/:col', (req, res) => {
  if (!colOr404(req, res)) return;
  res.json([...list(req.params.col)].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
});

adminApi.get('/collections/:col/:id', (req, res) => {
  if (!colOr404(req, res)) return;
  const doc = find(req.params.col, req.params.id);
  return doc ? res.json(doc) : bad(res, 'Not found.', 404);
});

adminApi.post('/collections/:col', (req, res) => {
  const schema = colOr404(req, res);
  if (!schema) return;
  const data = prepare(req.params.col, schema, validate(schema.fields, req.body));
  const doc = insert(req.params.col, data);
  audit(req.user, 'content.create', `${req.params.col}: ${doc[schema.titleField] || doc.id}`, ip(req));
  res.status(201).json(doc);
});

adminApi.put('/collections/:col/:id', (req, res) => {
  const schema = colOr404(req, res);
  if (!schema) return;
  if (!find(req.params.col, req.params.id)) return bad(res, 'Not found.', 404);
  const data = prepare(req.params.col, schema, validate(schema.fields, req.body, { partial: true }), req.params.id);
  const doc = update(req.params.col, req.params.id, data);
  audit(req.user, 'content.update', `${req.params.col}: ${doc[schema.titleField] || doc.id}`, ip(req));
  return res.json(doc);
});

adminApi.delete('/collections/:col/:id', (req, res) => {
  const schema = colOr404(req, res);
  if (!schema) return;
  const doc = find(req.params.col, req.params.id);
  if (!doc || !remove(req.params.col, req.params.id)) return bad(res, 'Not found.', 404);
  audit(req.user, 'content.delete', `${req.params.col}: ${doc[schema.titleField] || doc.id}`, ip(req));
  return res.json({ success: true });
});

adminApi.post('/collections/:col/reorder', (req, res) => {
  if (!colOr404(req, res)) return;
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter((x) => typeof x === 'string').slice(0, 1000) : null;
  if (!ids) return bad(res, 'Invalid order.');
  reorder(req.params.col, ids);
  audit(req.user, 'content.reorder', req.params.col, ip(req));
  return res.json({ success: true });
});

/* ---------------- settings ---------------- */
adminApi.get('/settings', (req, res) => res.json(getDb().settings));
adminApi.put('/settings', (req, res) => {
  const data = validate(settingsFields(), req.body, { partial: true });
  Object.assign(getDb().settings, data);
  save();
  audit(req.user, 'settings.update', Object.keys(data).join(', '), ip(req));
  res.json(getDb().settings);
});

/* ---------------- media ---------------- */
const mediaUpload = memoryUpload(25);
adminApi.get('/media', (req, res) => {
  const kind = req.query.kind;
  res.json(getDb().media.filter((m) => !kind || m.kind === kind));
});
adminApi.post('/media', single(mediaUpload, 'file'), (req, res) => {
  if (!req.file) return bad(res, 'Choose a file to upload.');
  const rec = saveMedia(req.file, { alt: req.body?.alt });
  audit(req.user, 'media.upload', `${rec.name} (${rec.kind})`, ip(req));
  return res.status(201).json(rec);
});
adminApi.patch('/media/:id', (req, res) => {
  const rec = getDb().media.find((m) => m.id === req.params.id);
  if (!rec) return bad(res, 'Not found.', 404);
  if (req.body?.name !== undefined) rec.name = String(req.body.name).replace(/[^\w\- ]+/g, ' ').trim().slice(0, 80) || rec.name;
  if (req.body?.alt !== undefined) rec.alt = String(req.body.alt).slice(0, 160);
  save();
  return res.json(rec);
});
adminApi.delete('/media/:id', (req, res) => {
  const rec = getDb().media.find((m) => m.id === req.params.id);
  if (!rec) return bad(res, 'Not found.', 404);
  const json = JSON.stringify({ c: getDb().collections, s: getDb().settings });
  if (json.includes(rec.url) && req.query.force !== '1') {
    return res.status(409).json({ success: false, inUse: true, message: 'This file is used on the website. Remove it from the content first, or delete anyway.' });
  }
  deleteMedia(rec.id);
  audit(req.user, 'media.delete', rec.name, ip(req));
  return res.json({ success: true });
});

/* ---------------- inbox (form submissions) ---------------- */
const TYPES = ['quotes', 'applications', 'subscribers', 'messages'];
const typeOr404 = (req, res) => (TYPES.includes(req.params.type) ? getDb().submissions[req.params.type] : (bad(res, 'Unknown inbox.', 404), null));

const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // block spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

adminApi.get('/inbox/:type.csv', (req, res) => {
  const items = typeOr404(req, res);
  if (!items) return;
  const keys = [...new Set(items.flatMap((i) => Object.keys(i)))].filter((k) => !['resume'].includes(k));
  const csv = [keys.map(csvCell).join(','), ...items.map((i) => keys.map((k) => csvCell(i[k])).join(','))].join('\r\n');
  audit(req.user, 'inbox.export', req.params.type, ip(req));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="earthsaathi-${req.params.type}-${now().slice(0, 10)}.csv"`);
  return res.send(`﻿${csv}`);
});

adminApi.get('/inbox/:type', (req, res) => {
  const items = typeOr404(req, res);
  if (items) res.json(items);
});

adminApi.patch('/inbox/:type/:id', (req, res) => {
  const items = typeOr404(req, res);
  if (!items) return;
  const rec = items.find((i) => i.id === req.params.id);
  if (!rec) return bad(res, 'Not found.', 404);
  const status = String(req.body?.status || '');
  if (!['new', 'read', 'replied', 'archived', 'unsubscribed'].includes(status)) return bad(res, 'Invalid status.');
  rec.status = status;
  if (typeof req.body?.note === 'string') rec.note = req.body.note.slice(0, 2000);
  save();
  return res.json(rec);
});

adminApi.delete('/inbox/:type/:id', (req, res) => {
  const items = typeOr404(req, res);
  if (!items) return;
  const i = items.findIndex((x) => x.id === req.params.id);
  if (i === -1) return bad(res, 'Not found.', 404);
  const [rec] = items.splice(i, 1);
  if (rec.resume) {
    const p = privatePath(rec.resume);
    if (p) fs.rmSync(p, { force: true });
  }
  save();
  audit(req.user, 'inbox.delete', `${req.params.type}: ${rec.email || rec.name}`, ip(req));
  return res.json({ success: true });
});

adminApi.get('/inbox/applications/:id/resume', (req, res) => {
  const rec = getDb().submissions.applications.find((a) => a.id === req.params.id);
  const p = rec && privatePath(rec.resume);
  if (!p || !fs.existsSync(p)) return bad(res, 'Résumé not found.', 404);
  audit(req.user, 'resume.download', rec.name, ip(req));
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'");
  res.setHeader('Content-Disposition', `${req.query.view ? 'inline' : 'attachment'}; filename="Resume_${rec.name.replace(/[^\w\- ]+/g, '').replace(/\s+/g, '_') || 'applicant'}.pdf"`);
  return res.sendFile(p);
});

/* ---------------- admin users ---------------- */
adminApi.get('/users', (req, res) => res.json(getDb().users.map(publicUser)));
adminApi.post(
  '/users',
  safe(async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
    const name = String(req.body?.name || '').trim().slice(0, 80);
    if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(email)) return bad(res, 'Enter a valid email.');
    if (getDb().users.some((u) => u.email === email)) return bad(res, 'That person already has an account.');
    const problem = passwordProblem(req.body?.password);
    if (problem) return bad(res, problem);
    const u = { id: newId(), email, name: name || email, passwordHash: await hashPassword(req.body.password), createdAt: now() };
    getDb().users.push(u);
    save();
    audit(req.user, 'user.create', email, ip(req));
    return res.status(201).json(publicUser(u));
  }),
);
adminApi.delete('/users/:id', (req, res) => {
  if (req.params.id === req.user.id) return bad(res, 'You cannot delete your own account.');
  const users = getDb().users;
  const i = users.findIndex((u) => u.id === req.params.id);
  if (i === -1) return bad(res, 'Not found.', 404);
  const [u] = users.splice(i, 1);
  destroyUserSessions(u.id);
  save();
  audit(req.user, 'user.delete', u.email, ip(req));
  return res.json({ success: true });
});

/* ---------------- activity ---------------- */
adminApi.get('/audit', (req, res) => res.json(getDb().audit.slice(0, 300)));

/* ---------------- errors ---------------- */
// eslint-disable-next-line no-unused-vars
adminApi.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error('[admin]', err);
  res.status(status).json({ success: false, message: status >= 500 ? 'Something went wrong.' : err.message });
});
