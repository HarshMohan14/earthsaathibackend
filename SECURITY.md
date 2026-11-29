# Security controls (VAPT reference)

Tested against the running server: unauthenticated access, brute force,
CSRF, cross-site requests, stored XSS, prototype pollution, malicious uploads,
path traversal, oversized and malformed bodies, header injection.

## Authentication & sessions
- Passwords hashed with **bcrypt (cost 12)**; minimum 12 characters with letters and numbers.
- Session id: 256-bit random value, stored **server-side**, sent in an
  `HttpOnly; SameSite=Strict` cookie (`__Host-` prefix + `Secure` in production).
- New session id on every sign-in (no fixation); sign-out destroys it;
  60-minute idle and 12-hour absolute timeouts; a password change signs out other devices.
- **Brute force:** 5 failures lock the account for 15 minutes, 20 lock the IP;
  sign-in endpoint also rate-limited. The same message and timing are returned
  whether or not an account exists (no user enumeration).
- Every sign-in, failed sign-in and change is written to the **Activity log** with IP.

## Request forgery & cross-site
- Per-session **CSRF token** required in `X-CSRF-Token` on every admin write.
- `Origin`/`Referer` must match the host on all API writes.
- No CORS: the API only serves its own origin.

## Input handling
- Every content field is validated against a schema: **unknown keys are dropped**
  (blocks `__proto__`/mass-assignment), types and lengths enforced, links must be
  `https://`/`mailto:`/`tel:` (no `javascript:`), images/PDFs must come from the media library.
- React escapes all output; server-rendered data is JSON-encoded with `<` escaped.
- Articles use a built-in Markdown renderer that creates elements, never raw HTML.
- Form text is trimmed, length-limited and newline-stripped where it reaches email headers.
- JSON bodies limited to 200 KB; malformed JSON returns a generic 400.
- Spreadsheet (CSV) exports neutralise formula injection.

## Files
- Real type detected from the file's bytes (JPG, PNG, WebP, GIF, PDF only — **SVG/HTML refused**).
- Saved under random UUID names; original names never touch the filesystem.
- Images ≤ 8 MB, PDFs ≤ 25 MB, résumés ≤ 5 MB.
- PDFs served with `Content-Security-Policy: sandbox` and `nosniff`.
- Résumés live in a private folder, downloadable only by signed-in admins.
- Raw templates, source files, `.env` and `data/` are never served.

## HTTP headers (every response)
`Content-Security-Policy` (script-src 'self', no inline scripts, frame-ancestors 'none'),
`Strict-Transport-Security` (production), `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `Permissions-Policy`.
`X-Powered-By` removed. API and admin: `Cache-Control: no-store`, `X-Robots-Tag: noindex`.

## Abuse
- Public forms: hidden honeypot field + 20 submissions / 10 min / IP.
- Admin API: 300 requests / min / session IP.

## Dependencies
`npm audit` reports **0 known vulnerabilities** (Express 4.22, Multer 2, Nodemailer 10).
Run `npm audit` monthly and update.

## Before going live
- [ ] Served over HTTPS only (redirect HTTP → HTTPS at the proxy)
- [ ] `NODE_ENV=production`, correct `SITE_URL`, `TRUST_PROXY=1` behind a proxy
- [ ] `ADMIN_PASSWORD` removed from `.env` after the first start
- [ ] `.env` readable only by the app user (`chmod 600 .env`)
- [ ] `data/` backed up daily and not inside any public web folder
- [ ] Old Supabase project disabled and its **service-role key rotated** (it was exposed in the old site's JavaScript)
