/*
  File uploads. Files are held in memory, their real type is detected from
  the first bytes (never trusting the name or the browser's MIME type), and
  they are saved under a random name. SVG/HTML are refused (script risk).
*/
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { config } from './config.js';
import { newId, now, getDb, save } from './store.js';

const MB = 1024 * 1024;

export function sniff(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg', kind: 'image' };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png', kind: 'image' };
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return { ext: 'webp', mime: 'image/webp', kind: 'image' };
  if (/^GIF8[79]a/.test(buf.subarray(0, 6).toString('latin1'))) return { ext: 'gif', mime: 'image/gif', kind: 'image' };
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return { ext: 'pdf', mime: 'application/pdf', kind: 'pdf' };
  if (buf.subarray(4, 8).toString('latin1') === 'ftyp') return { ext: 'mp4', mime: 'video/mp4', kind: 'video' };
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return { ext: 'webm', mime: 'video/webm', kind: 'video' };
  return null;
}

const cleanName = (n) =>
  String(n || 'file')
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w\- ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'file';

export const memoryUpload = (maxMb) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMb * MB, files: 1, fields: 30, fieldSize: 64 * 1024, parts: 40 },
  });

/** Wrap multer so its errors become friendly 400s. */
export const single = (uploader, field) => (req, res, next) =>
  uploader.single(field)(req, res, (err) => {
    if (!err) return next();
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'That file is too large.' : 'The upload could not be processed.';
    return res.status(400).json({ success: false, message });
  });

export function saveMedia(file, { alt = '' } = {}) {
  const type = sniff(file?.buffer);
  if (!type) {
    const e = new Error('Only JPG, PNG, WebP, GIF images, MP4/WebM videos and PDF files are allowed.');
    e.status = 400;
    throw e;
  }
  if (type.kind === 'image' && file.size > 8 * MB) {
    const e = new Error('Images must be smaller than 8 MB.');
    e.status = 400;
    throw e;
  }
  if (type.kind === 'video' && file.size > 20 * MB) {
    const e = new Error('Videos must be smaller than 20 MB. A short, compressed loop works best.');
    e.status = 400;
    throw e;
  }
  const id = newId();
  const name = `${id}.${type.ext}`;
  fs.writeFileSync(path.join(config.dataDir, 'uploads/public', name), file.buffer, { mode: 0o640 });
  const rec = { id, file: name, url: `/media/${name}`, kind: type.kind, mime: type.mime, size: file.size, name: cleanName(file.originalname), alt: String(alt).slice(0, 160), createdAt: now() };
  getDb().media.unshift(rec);
  save();
  return rec;
}

export function deleteMedia(id) {
  const db = getDb();
  const i = db.media.findIndex((m) => m.id === id);
  if (i === -1) return false;
  const [rec] = db.media.splice(i, 1);
  fs.rmSync(path.join(config.dataDir, 'uploads/public', rec.file), { force: true });
  save();
  return true;
}

/** Résumés: private folder, only reachable through the authenticated admin API. */
export function savePrivatePdf(file) {
  const type = sniff(file?.buffer);
  if (!type || type.kind !== 'pdf') {
    const e = new Error('Please attach your résumé as a PDF.');
    e.status = 400;
    throw e;
  }
  const name = `${newId()}.pdf`;
  fs.writeFileSync(path.join(config.dataDir, 'uploads/private', name), file.buffer, { mode: 0o640 });
  return name;
}

export const privatePath = (name) => (/^[0-9a-f-]{36}\.pdf$/.test(name) ? path.join(config.dataDir, 'uploads/private', name) : null);
export const publicPath = (name) => (/^[0-9a-f-]{36}\.(jpg|png|webp|gif|pdf|mp4|webm)$/.test(name) ? path.join(config.dataDir, 'uploads/public', name) : null);
