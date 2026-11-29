/* Read-only, published-only views of the content for the public website. */
import { config } from './config.js';
import { getDb, list } from './store.js';
import { COLLECTIONS } from './schemas.js';

const HIDDEN = new Set(['createdAt', 'updatedAt', 'published', 'order']);

function strip(doc) {
  const out = {};
  for (const [k, v] of Object.entries(doc)) if (!HIDDEN.has(k)) out[k] = v;
  return out;
}

function sorted(col) {
  const spec = COLLECTIONS[col]?.sort;
  const arr = list(col).filter((d) => d.published !== false);
  if (spec?.startsWith('-')) {
    const k = spec.slice(1);
    return arr.sort((a, b) => String(b[k] || '').localeCompare(String(a[k] || '')) || (a.order ?? 0) - (b.order ?? 0));
  }
  return arr.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export const pub = (col) => sorted(col).map(strip);

export function site() {
  const s = getDb().settings;
  return { ...s, url: config.siteUrl };
}

const PAGES = {
  home: () => ({
    industries: pub('industries'),
    products: pub('products'),
    news: pub('news'),
    partners: pub('partners'),
  }),
  solutions: () => ({ utilisation: pub('utilisation') }),
  project: () => ({ projects: pub('projects'), successStories: pub('successStories') }),
  research: () => ({
    papers: pub('papers'),
    articles: pub('articles').map(({ body, ...a }) => a),
    resources: pub('resources').slice(0, 3),
  }),
  resources: () => ({ resources: pub('resources'), papers: pub('papers').filter((p) => p.pdf) }),
  team: () => ({ team: pub('team'), advisors: pub('advisors') }),
  careers: () => ({ jobs: pub('jobs') }),
  article: (slug) => {
    const all = pub('articles');
    const article = all.find((a) => a.slug === slug);
    if (!article) return { notFound: true };
    return { article, more: all.filter((a) => a.slug !== slug).slice(0, 3).map(({ body, ...a }) => a) };
  },
};

export function page(name, param) {
  const fn = PAGES[name];
  if (!fn) return { notFound: true };
  return fn(param);
}

export const pageNames = Object.keys(PAGES);
