/*
  Serves the built website with server-side rendering:
  every public page is rendered to full HTML (with its title, description,
  Open Graph tags and structured data) before it leaves the server, so search
  engines and link previews see the real content. The browser then
  "hydrates" the same HTML and continues as a fast single-page app.
*/
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express from 'express';
import { config } from './config.js';
import { page, site, pub } from './content.js';

const REDIRECTS = {
  '/about': '/team',
  '/career': '/careers',
  '/newsletters': '/research',
  '/community': '/careers',
  '/projects': '/project',
  '/index.html': '/',
};

const safeJson = (data) =>
  JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export function seoFiles(app) {
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').set('Cache-Control', 'public, max-age=3600');
    res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      ['/', '1.0', 'weekly', today],
      ['/solutions', '0.9', 'monthly', today],
      ['/project', '0.8', 'monthly', today],
      ['/research', '0.8', 'weekly', today],
      ['/resources', '0.7', 'monthly', today],
      ['/team', '0.7', 'monthly', today],
      ['/careers', '0.6', 'weekly', today],
      ...pub('articles').map((a) => [`/research/${a.slug}`, '0.7', 'yearly', a.date || today]),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(([p, pr, cf, lm]) => `  <url><loc>${config.siteUrl}${p}</loc><lastmod>${lm}</lastmod><changefreq>${cf}</changefreq><priority>${pr}</priority></url>`)
      .join('\n')}\n</urlset>\n`;
    res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(xml);
  });
}

const xml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function rssFeed(app) {
  app.get('/rss.xml', (req, res) => {
    const items = pub('articles')
      .slice(0, 30)
      .map(
        (a) => `  <item>
    <title>${xml(a.title)}</title>
    <link>${config.siteUrl}/research/${xml(a.slug)}</link>
    <guid isPermaLink="true">${config.siteUrl}/research/${xml(a.slug)}</guid>
    <pubDate>${new Date(`${a.date}T09:00:00Z`).toUTCString()}</pubDate>
    <description>${xml(a.excerpt)}</description>
  </item>`,
      )
      .join('\n');
    res.type('application/rss+xml').set('Cache-Control', 'public, max-age=3600').send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>EarthSaathi — articles</title>
  <link>${config.siteUrl}/research</link>
  <atom:link href="${config.siteUrl}/rss.xml" rel="self" type="application/rss+xml"/>
  <description>Articles and newsletters from EarthSaathi on CO₂ capture and biogas upgrading.</description>
  <language>en-in</language>
${items}
</channel>
</rss>
`);
  });
}

export async function setupSite(app) {
  const clientDir = path.join(config.siteDir, 'client');
  const entry = path.join(config.siteDir, 'server', 'entry-server.js');
  if (!fs.existsSync(path.join(clientDir, 'index.html')) || !fs.existsSync(entry)) {
    console.warn(`ℹ️  No built website at ${config.siteDir} — serving the API only (run "npm run build" in EarthSaathiV2).`);
    return false;
  }
  const template = fs.readFileSync(path.join(clientDir, 'index.html'), 'utf8');
  const adminHtml = fs.readFileSync(path.join(clientDir, 'admin.html'), 'utf8');
  const { render } = await import(pathToFileURL(entry).href);

  // permanent redirects for old URLs + trailing slashes (one canonical URL per page)
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const target = REDIRECTS[req.path];
    if (target) return res.redirect(301, target);
    if (req.path.length > 1 && req.path.endsWith('/') && !req.path.startsWith('/api/')) {
      const q = req.originalUrl.slice(req.path.length);
      return res.redirect(301, req.path.replace(/\/+$/, '') + q);
    }
    return next();
  });

  // never expose the raw templates
  app.use((req, res, next) => (/\.html?$/i.test(req.path) ? res.status(404).type('text/plain').send('Not found') : next()));

  // fingerprinted build files: cache forever
  app.use('/assets', express.static(path.join(clientDir, 'assets'), { immutable: true, maxAge: '1y', index: false, fallthrough: false }));
  // other public files (images, PDFs in /downloads, manifest)
  app.use(express.static(clientDir, { index: false, maxAge: '7d', dotfiles: 'deny', redirect: false }));

  // the admin panel is a client-only app, never indexed
  app.get(['/admin', '/admin/*'], (req, res) => {
    res.set({ 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' });
    res.type('html').send(adminHtml);
  });

  app.get('*', async (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/media/')) return next();
    try {
      const url = new URL(req.originalUrl, config.siteUrl);
      const request = new Request(url.href, { method: 'GET' });
      const out = await render(request, { loadSite: site, loadPage: page });
      if (out.redirect) return res.redirect(out.status || 302, out.redirect);
      const html = template
        .replace('<!--app-head-->', out.head)
        .replace('<!--app-html-->', out.html)
        .replace('<!--app-data-->', out.data ? `<script type="application/json" id="es-data">${safeJson(out.data)}</script>` : '');
      res.status(out.status || 200);
      res.set('Cache-Control', 'no-cache');
      return res.type('html').send(html);
    } catch (err) {
      console.error('[ssr]', err);
      return next(err);
    }
  });

  console.log(`🌐 Serving the website (server-rendered) from ${config.siteDir}`);
  return true;
}
