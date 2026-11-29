import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = process.env;

export const config = {
  root: ROOT,
  isProd: env.NODE_ENV === 'production',
  port: Number(env.PORT) || 5000,

  // Public address of the website (used for canonical URLs, sitemap, Open Graph)
  siteUrl: (env.SITE_URL || 'https://earthsaathi.com').replace(/\/+$/, ''),
  // Built website (EarthSaathiV2/dist). When present, pages are server-rendered.
  siteDir: path.resolve(ROOT, env.SITE_DIR || '../EarthSaathiV2/dist'),
  // Content database, uploads and résumés live here (back this folder up!)
  dataDir: path.resolve(ROOT, env.DATA_DIR || 'data'),

  // Number of reverse proxies in front of the app (e.g. 1 behind nginx / Render)
  trustProxy: env.TRUST_PROXY === undefined ? 1 : Number(env.TRUST_PROXY),
  // Set to "true" only when the site is served over HTTPS (enables Secure cookies + HSTS)
  https: env.HTTPS ? env.HTTPS === 'true' : env.NODE_ENV === 'production',

  mail: {
    to: (env.MAIL_TO || 'info@earthsaathi.com').trim(),
    user: (env.EMAIL_USER || '').trim(),
    pass: (env.EMAIL_APP_PASSWORD || env.EMAIL_PASSWORD || '').replace(/\s+/g, ''),
    smtpHost: env.SMTP_HOST || '',
    smtpPort: Number(env.SMTP_PORT) || 465,
    smtpSecure: env.SMTP_SECURE !== 'false',
  },

  admin: {
    // Used ONCE to create the first admin account when none exists
    bootstrapEmail: (env.ADMIN_EMAIL || '').trim().toLowerCase(),
    bootstrapPassword: env.ADMIN_PASSWORD || '',
    sessionIdleMinutes: Number(env.SESSION_IDLE_MINUTES) || 60,
    sessionMaxHours: Number(env.SESSION_MAX_HOURS) || 12,
  },
};
