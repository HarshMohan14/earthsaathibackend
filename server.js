/*
  EarthSaathi server
  ------------------
  • Website: server-rendered pages + static files (from EarthSaathiV2/dist)
  • /admin: content management panel
  • /api/public: content for the website + forms (quote, careers, newsletter, contact)
  • /api/admin: authenticated CMS API
  • /media: uploaded images and PDFs
  Every form submission is saved in the admin inbox AND emailed to MAIL_TO.
*/
import express from 'express';
import compression from 'compression';
import { config } from './src/config.js';
import { loadStore } from './src/store.js';
import { seed } from './src/seed.js';
import { bootstrapAdmin, loadSession } from './src/auth.js';
import { apiHeaders, permissionsPolicy, sameOrigin, securityHeaders } from './src/security.js';
import { publicApi, mediaRouter } from './src/routes/public.js';
import { adminApi } from './src/routes/admin.js';
import { rssFeed, seoFiles, setupSite } from './src/ssr.js';
import { deliver, mailReady } from './src/mail.js';

loadStore(seed);
await bootstrapAdmin();

if (process.argv.includes('--test-mail')) {
  try {
    await deliver({ subject: 'EarthSaathi website — test email', title: 'Mail is working', rows: [['Status', 'Website forms will reach this inbox.']] });
    console.log(`✅ Test email sent to ${config.mail.to}`);
    process.exit(0);
  } catch (e) {
    console.error('❌ Test email failed:', e.message);
    process.exit(1);
  }
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);
app.set('etag', 'strong');

app.use(securityHeaders);
app.use(permissionsPolicy);
app.use(compression());

app.use('/api', apiHeaders, sameOrigin, express.json({ limit: '200kb', strict: true }));
app.use('/api/public', publicApi);
app.use('/api/admin', loadSession, adminApi);
app.get('/api/health', (req, res) => res.json({ status: 'ok', mail: mailReady }));
app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'Not found' }));

app.use('/media', mediaRouter);
seoFiles(app);
rssFeed(app);
await setupSite(app);

app.use((req, res) => res.status(404).type('text/plain').send('Not found'));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.type === 'entity.parse.failed' ? 400 : err.type === 'entity.too.large' ? 413 : err.status || 500;
  if (status >= 500) console.error(err);
  const message = status === 400 ? 'Invalid request.' : status === 413 ? 'Request too large.' : 'Something went wrong.';
  if (req.path.startsWith('/api/')) return res.status(status).json({ success: false, message });
  return res.status(status).type('text/plain').send(message);
});

app.listen(config.port, () => {
  console.log(`🚀 EarthSaathi on http://localhost:${config.port}`);
  console.log(mailReady ? `📬 Form submissions are emailed to ${config.mail.to}` : '⚠️  Email not configured (EMAIL_USER / EMAIL_APP_PASSWORD) — submissions are still saved in the admin inbox.');
});
