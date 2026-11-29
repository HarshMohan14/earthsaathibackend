import fs from 'node:fs';
import express from 'express';
import { getDb, newId, now, save } from '../store.js';
import { page, site, pageNames } from '../content.js';
import { deliver } from '../mail.js';
import { memoryUpload, single, savePrivatePdf, publicPath } from '../uploads.js';
import { rateLimit } from '../security.js';

export const publicApi = express.Router();

/* ---------------- content ---------------- */
publicApi.get('/site', (req, res) => res.json(site()));
publicApi.get('/page/:name', (req, res) => {
  if (!pageNames.includes(req.params.name) || req.params.name === 'article') return res.status(404).json({ notFound: true });
  return res.json(page(req.params.name));
});
publicApi.get('/article/:slug', (req, res) => {
  const slug = String(req.params.slug).slice(0, 100);
  const data = page('article', slug);
  return res.status(data.notFound ? 404 : 200).json(data);
});

/* ---------------- forms ---------------- */
const formLimit = rateLimit({ windowMs: 10 * 60 * 1000, max: 20, message: 'Too many submissions. Please try again in a few minutes.' });
const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/;
const clip = (v, n = 200) => String(v ?? '').replace(/\u0000/g, '').trim().slice(0, n);
const oneLine = (v, n) => clip(v, n).replace(/[\r\n]+/g, ' ');

function need(body, fields) {
  const missing = fields.filter((f) => !clip(body[f]));
  if (missing.length) throw Object.assign(new Error(`Please fill in: ${missing.join(', ')}.`), { status: 400 });
  if (body.email !== undefined && !EMAIL_RE.test(clip(body.email))) throw Object.assign(new Error('Please enter a valid email address.'), { status: 400 });
}

const handle = (fn) => async (req, res) => {
  const body = req.body || {};
  if (clip(body.website)) return res.json({ success: true }); // honeypot: bots fill hidden fields
  try {
    await fn(body, req);
    return res.json({ success: true });
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500 && status !== 503) console.error(`[form ${req.path}]`, err.message);
    // the submission is already saved in the admin inbox even if email fails
    if (status === 503 || (status >= 500 && err.saved)) return res.json({ success: true });
    return res.status(status).json({ success: false, message: status >= 500 ? 'We could not send your message right now. Please try again shortly.' : err.message });
  }
};

async function store(kind, record, mailArgs) {
  const rec = { id: newId(), status: 'new', createdAt: now(), ...record };
  getDb().submissions[kind].unshift(rec);
  save();
  try {
    await deliver({ ...mailArgs, adminPath: `/admin/inbox/${kind}` });
  } catch (e) {
    e.saved = true;
    throw e;
  }
  return rec;
}

publicApi.post(
  '/quote',
  formLimit,
  handle(async (b) => {
    need(b, ['name', 'company', 'email', 'phone', 'industry', 'gas', 'location']);
    const r = {
      name: oneLine(b.name, 100),
      company: oneLine(b.company, 120),
      email: oneLine(b.email, 160),
      phone: oneLine(b.phone, 40),
      industry: oneLine(b.industry, 80),
      gas: oneLine(b.gas, 80),
      flow: oneLine(b.flow, 40),
      location: oneLine(b.location, 120),
      message: clip(b.message, 400),
    };
    await store('quotes', r, {
      subject: `Quote request — ${r.company} (${r.industry})`,
      title: 'New quote request',
      replyTo: r.email,
      rows: [
        ['Name', r.name],
        ['Company / plant', r.company],
        ['Work email', r.email],
        ['Phone', r.phone],
        ['Industry', r.industry],
        ['Gas to treat', r.gas],
        ['Gas flow (Nm³/h)', r.flow],
        ['Plant location', r.location],
        ['Notes', r.message],
      ],
    });
  }),
);

const resumeUpload = memoryUpload(5);
publicApi.post(
  '/careers',
  formLimit,
  single(resumeUpload, 'resume'),
  handle(async (b, req) => {
    need(b, ['name', 'email', 'city', 'education']);
    if (!req.file) throw Object.assign(new Error('Please attach your résumé (PDF).'), { status: 400 });
    const resume = savePrivatePdf(req.file);
    const linkedin = oneLine(b.linkedin, 300);
    const r = {
      name: oneLine(b.name, 100),
      email: oneLine(b.email, 160),
      city: oneLine(b.city, 100),
      education: oneLine(b.education, 160),
      linkedin: /^https?:\/\//i.test(linkedin) ? linkedin : '',
      role: oneLine(b.role, 100),
      resume,
      resumeName: clip(req.file.originalname, 120).replace(/[^\w.\- ]+/g, '_'),
    };
    const safe = r.name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'applicant';
    await store('applications', r, {
      subject: `Job application — ${r.name}${r.role ? ` (${r.role})` : ''}`,
      title: 'New job application',
      replyTo: r.email,
      rows: [
        ['Name', r.name],
        ['Email', r.email],
        ['Position', r.role || 'General application'],
        ['Current city', r.city],
        ['Education', r.education],
        ['LinkedIn', r.linkedin],
        ['Résumé', `${r.resumeName} (attached)`],
      ],
      attachments: [{ filename: `Resume_${safe}.pdf`, content: req.file.buffer, contentType: 'application/pdf' }],
    });
  }),
);

publicApi.post(
  '/newsletter',
  formLimit,
  handle(async (b) => {
    need(b, ['email']);
    const email = oneLine(b.email, 160).toLowerCase();
    const subs = getDb().submissions.subscribers;
    const existing = subs.find((s) => s.email === email);
    if (existing) {
      if (existing.status === 'unsubscribed') {
        existing.status = 'new';
        save();
      }
      return;
    }
    await store('subscribers', { email, source: oneLine(b.source || 'website', 40) }, {
      subject: `Newsletter sign-up — ${email}`,
      title: 'New newsletter subscriber',
      replyTo: email,
      rows: [['Email', email]],
    });
  }),
);

publicApi.post(
  '/contact',
  formLimit,
  handle(async (b) => {
    need(b, ['name', 'email', 'message']);
    const r = { name: oneLine(b.name, 100), email: oneLine(b.email, 160), phone: oneLine(b.phone, 40), subject: oneLine(b.subject, 160), message: clip(b.message, 4000) };
    await store('messages', r, {
      subject: `Website message — ${r.name}`,
      title: 'New message from the website',
      replyTo: r.email,
      rows: [
        ['Name', r.name],
        ['Email', r.email],
        ['Phone', r.phone],
        ['Subject', r.subject],
        ['Message', r.message],
      ],
    });
  }),
);

/* ---------------- uploaded media (public) ---------------- */
export const mediaRouter = express.Router();
mediaRouter.get('/:file', (req, res) => {
  const p = publicPath(req.params.file);
  const rec = p && getDb().media.find((m) => m.file === req.params.file);
  if (!rec || !fs.existsSync(p)) return res.status(404).type('text/plain').send('Not found');
  res.setHeader('Content-Type', rec.mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  if (rec.kind === 'pdf') {
    res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'; object-src 'none'");
    const fname = `${rec.name.replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-') || 'document'}.pdf`;
    res.setHeader('Content-Disposition', `${req.query.download ? 'attachment' : 'inline'}; filename="${fname}"`);
  }
  return res.sendFile(p);
});
