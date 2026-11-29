/*
  Admin authentication
  - Passwords: bcrypt (cost 12), minimum 12 characters with letters + numbers.
  - Sessions: random 256-bit id in an HttpOnly, SameSite=Strict cookie
    (Secure over HTTPS), stored server-side; new id on every login;
    idle and absolute timeouts; logout destroys the session.
  - CSRF: per-session token that must be sent in the X-CSRF-Token header.
  - Brute force: per-IP and per-account lockouts; same answer and timing
    whether or not the account exists.
*/
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { audit, getDb, newId, now, save } from './store.js';

const COOKIE = config.https ? '__Host-es_sid' : 'es_sid';
const sessions = new Map(); // sid -> { userId, csrf, created, seen }
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-placeholder', 12);

export const passwordProblem = (pw) => {
  if (typeof pw !== 'string' || pw.length < 12) return 'Password must be at least 12 characters.';
  if (pw.length > 128) return 'Password is too long.';
  if (!/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) return 'Password must contain letters and numbers.';
  return null;
};

export const hashPassword = (pw) => bcrypt.hash(pw, 12);
export const publicUser = (u) => u && { id: u.id, email: u.email, name: u.name, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt };

export async function bootstrapAdmin() {
  const db = getDb();
  if (db.users.length) return;
  const { bootstrapEmail: email, bootstrapPassword: pw } = config.admin;
  if (!email || !pw) {
    console.warn('⚠️  No admin account yet. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env (or run `npm run create-admin`).');
    return;
  }
  const problem = passwordProblem(pw);
  if (problem) {
    console.warn(`⚠️  ADMIN_PASSWORD rejected: ${problem}`);
    return;
  }
  db.users.push({ id: newId(), email, name: 'Administrator', passwordHash: await hashPassword(pw), createdAt: now() });
  save();
  audit(null, 'admin.bootstrap', email);
  console.log(`👤 Created admin account ${email}. You can now remove ADMIN_PASSWORD from .env.`);
}

/* ---------- cookies ---------- */
function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

function setSessionCookie(res, sid) {
  const parts = [`${COOKIE}=${sid}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${config.admin.sessionMaxHours * 3600}`];
  if (config.https) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${config.https ? '; Secure' : ''}`);
}

/* ---------- lockouts ---------- */
const ipFails = new Map(); // ip -> {count, until}
const acctFails = new Map(); // email -> {count, until}
const LOCK_MS = 15 * 60 * 1000;

function locked(map, key) {
  const r = map.get(key);
  return r && r.until && r.until > Date.now();
}
function fail(map, key, limit) {
  const r = map.get(key) || { count: 0, until: 0 };
  if (r.until && r.until < Date.now()) Object.assign(r, { count: 0, until: 0 });
  r.count += 1;
  if (r.count >= limit) r.until = Date.now() + LOCK_MS;
  map.set(key, r);
}

/* ---------- handlers ---------- */
export async function login(req, res) {
  const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 200);
  const password = String(req.body?.password || '').slice(0, 200);
  const generic = { success: false, message: 'Incorrect email or password.' };

  if (locked(ipFails, req.ip) || locked(acctFails, email)) {
    audit({ email }, 'login.blocked', 'locked out', req.ip);
    return res.status(429).json({ success: false, message: 'Too many failed attempts. Try again in 15 minutes.' });
  }

  const user = getDb().users.find((u) => u.email === email);
  const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
  if (!user || !ok) {
    fail(ipFails, req.ip, 20);
    fail(acctFails, email, 5);
    audit({ email }, 'login.failed', '', req.ip);
    return res.status(401).json(generic);
  }

  ipFails.delete(req.ip);
  acctFails.delete(email);
  // fresh session id (prevents session fixation); drop this user's other sessions? keep multi-device
  const sid = crypto.randomBytes(32).toString('hex');
  const csrf = crypto.randomBytes(32).toString('hex');
  sessions.set(sid, { userId: user.id, csrf, created: Date.now(), seen: Date.now() });
  user.lastLoginAt = now();
  save();
  audit(user, 'login.success', '', req.ip);
  setSessionCookie(res, sid);
  return res.json({ success: true, user: publicUser(user), csrf });
}

export function logout(req, res) {
  const sid = readCookie(req, COOKIE);
  if (sid) sessions.delete(sid);
  clearSessionCookie(res);
  if (req.user) audit(req.user, 'logout', '', req.ip);
  res.json({ success: true });
}

export function destroyUserSessions(userId, exceptSid) {
  for (const [sid, s] of sessions) if (s.userId === userId && sid !== exceptSid) sessions.delete(sid);
}

/* Attach req.user if the session is valid. */
export function loadSession(req, res, next) {
  const sid = readCookie(req, COOKIE);
  if (!sid || !/^[a-f0-9]{64}$/.test(sid)) return next();
  const s = sessions.get(sid);
  if (!s) return next();
  const t = Date.now();
  if (t - s.seen > config.admin.sessionIdleMinutes * 60000 || t - s.created > config.admin.sessionMaxHours * 3600000) {
    sessions.delete(sid);
    clearSessionCookie(res);
    return next();
  }
  const user = getDb().users.find((u) => u.id === s.userId);
  if (!user) {
    sessions.delete(sid);
    return next();
  }
  s.seen = t;
  req.user = user;
  req.session = s;
  req.sid = sid;
  return next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ success: false, message: 'Please sign in.' });
  if (!['GET', 'HEAD'].includes(req.method)) {
    const token = req.get('x-csrf-token') || '';
    const a = Buffer.from(token);
    const b = Buffer.from(req.session.csrf);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(403).json({ success: false, message: 'Your session token is invalid. Reload the page.' });
    }
  }
  return next();
}

export function me(req, res) {
  if (!req.user) return res.json({ success: true, user: null });
  return res.json({ success: true, user: publicUser(req.user), csrf: req.session.csrf });
}
