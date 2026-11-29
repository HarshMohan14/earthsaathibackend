import helmet from 'helmet';
import { config } from './config.js';

/* Strict security headers for every response. */
export const securityHeaders = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"], // inline style attributes used by animations
      imgSrc: ["'self'", 'data:', 'blob:'],
      fontSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      mediaSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameSrc: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      manifestSrc: ["'self'"],
      workerSrc: ["'self'", 'blob:'],
      ...(config.https ? { upgradeInsecureRequests: [] } : {}),
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  crossOriginResourcePolicy: { policy: 'same-origin' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  strictTransportSecurity: config.https ? { maxAge: 31536000, includeSubDomains: true, preload: false } : false,
  xFrameOptions: { action: 'deny' },
});

export function permissionsPolicy(req, res, next) {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
  next();
}

/* Fixed-window in-memory rate limiter. */
export function rateLimit({ windowMs, max, message = 'Too many requests. Please try again later.', key = (req) => req.ip }) {
  const hits = new Map();
  setInterval(() => {
    const t = Date.now();
    for (const [k, v] of hits) if (t - v.start > windowMs) hits.delete(k);
  }, windowMs).unref();
  return (req, res, next) => {
    const k = key(req);
    const t = Date.now();
    const rec = hits.get(k);
    if (!rec || t - rec.start > windowMs) {
      hits.set(k, { start: t, count: 1 });
      return next();
    }
    rec.count += 1;
    if (rec.count > max) {
      res.setHeader('Retry-After', Math.ceil((rec.start + windowMs - t) / 1000));
      return res.status(429).json({ success: false, message });
    }
    return next();
  };
}

/*
  Reject cross-site state-changing requests (CSRF defence in depth on top of
  SameSite=Strict cookies and the per-session CSRF token).
*/
export function sameOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin') || req.get('referer');
  if (!origin) return next(); // non-browser clients; admin routes still need the CSRF header
  try {
    const o = new URL(origin);
    const host = req.get('x-forwarded-host') || req.get('host');
    if (o.host === host) return next();
  } catch {
    /* fall through */
  }
  return res.status(403).json({ success: false, message: 'Cross-site request blocked.' });
}

/* Never cache API responses; never let search engines index them. */
export function apiHeaders(req, res, next) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
}
