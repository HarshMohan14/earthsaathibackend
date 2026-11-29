/*
  Content model. Each collection's fields drive BOTH the server-side
  validation (whitelist, types, limits) and the admin panel's forms.

  Field types: text, textarea, markdown, number, boolean, date, url, email,
  select, list (array of strings), objectList (array of {subfields}),
  image (uploaded image or /public path), video (uploaded MP4/WebM or /public
  path), file (uploaded PDF), slug.
*/

export const ICONS = ['FlaskConical', 'Sprout', 'BrickWall', 'Snowflake', 'Fuel', 'Plane', 'Flame', 'Leaf', 'Factory', 'Droplets', 'Wind', 'Recycle'];

const published = { name: 'published', label: 'Published (visible on the website)', type: 'boolean', default: true };

export const COLLECTIONS = {
  industries: {
    label: 'Industries',
    singular: 'Industry',
    group: 'Home',
    description: 'The circular industry cards that scroll across the home page.',
    titleField: 'name',
    subtitleField: 'source',
    fields: [
      { name: 'name', label: 'Industry', type: 'text', required: true, max: 80 },
      { name: 'source', label: 'CO₂ source', type: 'text', max: 80 },
      { name: 'tag', label: 'Tag', type: 'text', max: 40, help: 'e.g. Process CO₂' },
      { name: 'image', label: 'Photo', type: 'image' },
      published,
    ],
  },
  products: {
    label: 'Products',
    singular: 'Product',
    group: 'Home',
    description: 'The photo pills under the industries row: what captured CO₂ becomes.',
    titleField: 'name',
    fields: [
      { name: 'name', label: 'Product', type: 'text', required: true, max: 60 },
      { name: 'image', label: 'Photo', type: 'image' },
      { name: 'icon', label: 'Icon (old design, unused)', type: 'select', options: ICONS, default: 'Leaf' },
      published,
    ],
  },
  news: {
    label: 'News',
    singular: 'News item',
    group: 'Home',
    description: 'Awards, funding, incubation and events. The item marked “Featured” is shown large.',
    titleField: 'title',
    subtitleField: 'dateLabel',
    sort: '-date',
    fields: [
      { name: 'title', label: 'Headline', type: 'text', required: true, max: 140 },
      { name: 'category', label: 'Category', type: 'text', max: 40, help: 'e.g. Award, Funding, Incubation' },
      { name: 'dateLabel', label: 'Date as shown', type: 'text', max: 40, help: 'e.g. Nov 2026' },
      { name: 'date', label: 'Date (for sorting)', type: 'date' },
      { name: 'summary', label: 'Summary', type: 'textarea', required: true, max: 400 },
      { name: 'image', label: 'Photo', type: 'image' },
      { name: 'imageAlt', label: 'Photo description (for screen readers and Google)', type: 'text', max: 160 },
      { name: 'url', label: 'Link (LinkedIn post, article…)', type: 'url' },
      { name: 'featured', label: 'Featured (large card)', type: 'boolean' },
      published,
    ],
  },
  partners: {
    label: 'Ecosystem partners',
    singular: 'Partner',
    group: 'Home',
    titleField: 'name',
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true, max: 80 },
      { name: 'logo', label: 'Logo', type: 'image', help: 'PNG with a transparent or white background works best.' },
      { name: 'info', label: 'What they did with us', type: 'textarea', max: 240, help: 'Shown when a visitor hovers or taps the logo. Leave empty to show just the logo.' },
      { name: 'url', label: 'Website', type: 'url' },
      published,
    ],
  },
  utilisation: {
    label: 'CO₂ uses',
    singular: 'CO₂ use',
    group: 'Solutions',
    description: '“Where the captured CO₂ goes” cards on the Solutions page.',
    titleField: 'title',
    subtitleField: 'result',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, max: 80 },
      { name: 'image', label: 'Photo', type: 'image' },
      { name: 'imageAlt', label: 'Photo description (for screen readers and Google)', type: 'text', max: 160 },
      { name: 'icon', label: 'Icon (old design, unused)', type: 'select', options: ICONS, default: 'Leaf' },
      { name: 'chips', label: 'Process steps', type: 'list', max: 40, help: 'One per line. The first is highlighted red; the end product is added last in navy.' },
      { name: 'result', label: 'End product', type: 'text', max: 60 },
      { name: 'chart', label: 'Show the algae growth chart', type: 'boolean' },
      published,
    ],
  },
  projects: {
    label: 'Projects',
    singular: 'Project',
    group: 'Projects',
    titleField: 'title',
    subtitleField: 'location',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, max: 120 },
      { name: 'short', label: 'Short name (project index)', type: 'text', required: true, max: 80 },
      { name: 'location', label: 'Location line', type: 'text', max: 120 },
      { name: 'image', label: 'Main photo', type: 'image' },
      { name: 'imageAlt', label: 'Photo description (for screen readers and Google)', type: 'text', max: 160 },
      { name: 'overview', label: 'Overview', type: 'textarea', required: true, max: 1200 },
      {
        name: 'steps',
        label: 'How it works (optional)',
        type: 'objectList',
        max: 6,
        fields: [
          { name: 'label', label: 'Step', type: 'text', required: true, max: 40 },
          { name: 'image', label: 'Image', type: 'image' },
        ],
      },
      { name: 'listTitle', label: 'List heading', type: 'text', max: 40, default: 'Key benefits' },
      { name: 'list', label: 'List items', type: 'list', max: 160 },
      { name: 'applications', label: 'Applications (tags)', type: 'list', max: 60 },
      { name: 'applicationsText', label: 'Applications text', type: 'textarea', max: 600 },
      { name: 'pdf', label: 'Project brochure (PDF)', type: 'file' },
      published,
    ],
  },
  successStories: {
    label: 'Success stories',
    singular: 'Success story',
    group: 'Projects',
    description: 'Not shown on the current design. Kept for later use.',
    titleField: 'title',
    subtitleField: 'client',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, max: 120 },
      { name: 'client', label: 'Client / partner', type: 'text', max: 80 },
      { name: 'location', label: 'Location', type: 'text', max: 80 },
      { name: 'metric', label: 'Key result', type: 'text', max: 30, help: 'e.g. 99.5%' },
      { name: 'metricLabel', label: 'Result label', type: 'text', max: 60, help: 'e.g. CO₂ removed from biogas' },
      { name: 'summary', label: 'Story', type: 'textarea', required: true, max: 800 },
      { name: 'image', label: 'Photo', type: 'image' },
      { name: 'url', label: 'Read more link', type: 'url' },
      { name: 'pdf', label: 'Case study (PDF)', type: 'file' },
      published,
    ],
  },
  papers: {
    label: 'Research papers',
    singular: 'Research paper',
    group: 'Research',
    titleField: 'title',
    subtitleField: 'year',
    sort: '-year',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, max: 300 },
      { name: 'year', label: 'Year', type: 'text', required: true, max: 4, pattern: '^\\d{4}$' },
      { name: 'authors', label: 'Authors', type: 'text', required: true, max: 200 },
      { name: 'journal', label: 'Journal, volume, pages', type: 'text', max: 200 },
      { name: 'doi', label: 'DOI', type: 'text', max: 100, pattern: '^10\\.\\S+$', help: 'e.g. 10.1002/kin.70012' },
      { name: 'pdf', label: 'PDF (if you may share it)', type: 'file' },
      { name: 'url', label: 'Other link', type: 'url' },
      published,
    ],
  },
  articles: {
    label: 'Articles & newsletters',
    singular: 'Article',
    group: 'Research',
    description: 'Each article gets its own page (good for Google).',
    titleField: 'title',
    subtitleField: 'date',
    sort: '-date',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, max: 140 },
      { name: 'slug', label: 'Web address', type: 'slug', from: 'title', max: 90, help: 'Leave empty to generate from the title.' },
      { name: 'date', label: 'Publish date', type: 'date', required: true },
      { name: 'subtitle', label: 'Subtitle', type: 'text', max: 160 },
      { name: 'excerpt', label: 'Summary (also used for Google)', type: 'textarea', required: true, max: 300 },
      { name: 'image', label: 'Cover image', type: 'image' },
      { name: 'imageAlt', label: 'Photo description (for screen readers and Google)', type: 'text', max: 160 },
      { name: 'body', label: 'Article', type: 'markdown', max: 60000, help: 'Use # for headings, **bold**, *italic*, - lists, [link](https://…)' },
      { name: 'pdf', label: 'PDF version', type: 'file' },
      { name: 'externalUrl', label: 'External link (e.g. LinkedIn newsletter)', type: 'url' },
      { name: 'author', label: 'Author', type: 'text', max: 80 },
      published,
    ],
  },
  resources: {
    label: 'Resources & downloads',
    singular: 'Resource',
    group: 'Research',
    description: 'Brochures, reports and other PDFs listed on the Resources page.',
    titleField: 'title',
    subtitleField: 'category',
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, max: 140 },
      { name: 'category', label: 'Type', type: 'select', options: ['Brochure', 'Report', 'Whitepaper', 'Case study', 'Newsletter', 'Presentation', 'Policy', 'Other'], default: 'Brochure' },
      { name: 'description', label: 'Description', type: 'textarea', max: 400 },
      { name: 'file', label: 'PDF', type: 'file', required: true },
      { name: 'cover', label: 'Cover image', type: 'image' },
      { name: 'date', label: 'Date', type: 'date' },
      published,
    ],
  },
  team: {
    label: 'Founders & team',
    singular: 'Team member',
    group: 'Team',
    titleField: 'name',
    subtitleField: 'role',
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true, max: 80 },
      { name: 'role', label: 'Role', type: 'text', required: true, max: 80 },
      { name: 'bio', label: 'Bio', type: 'textarea', required: true, max: 600 },
      { name: 'photo', label: 'Photo', type: 'image' },
      { name: 'linkedin', label: 'LinkedIn', type: 'url' },
      { name: 'email', label: 'Email (optional, shown publicly)', type: 'email' },
      published,
    ],
  },
  advisors: {
    label: 'Advisors',
    singular: 'Advisor',
    group: 'Team',
    titleField: 'name',
    subtitleField: 'role',
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true, max: 80 },
      { name: 'role', label: 'Role', type: 'text', required: true, max: 80 },
      { name: 'bio', label: 'Bio', type: 'textarea', max: 600 },
      { name: 'photo', label: 'Photo', type: 'image' },
      { name: 'linkedin', label: 'LinkedIn', type: 'url' },
      published,
    ],
  },
  jobs: {
    label: 'Open positions',
    singular: 'Position',
    group: 'Careers',
    description: 'Shown on the Careers page (and to Google Jobs).',
    titleField: 'title',
    subtitleField: 'location',
    fields: [
      { name: 'title', label: 'Job title', type: 'text', required: true, max: 100 },
      { name: 'type', label: 'Type', type: 'select', options: ['Full-time', 'Internship', 'Part-time', 'Contract'], default: 'Full-time' },
      { name: 'location', label: 'Location', type: 'text', max: 80, default: 'Mumbai, India' },
      { name: 'date', label: 'Posted on', type: 'date' },
      { name: 'summary', label: 'Summary', type: 'textarea', required: true, max: 400 },
      { name: 'description', label: 'Full description', type: 'markdown', max: 20000 },
      published,
    ],
  },
};

export const SETTINGS_SCHEMA = {
  label: 'Site settings',
  sections: [
    {
      title: 'Contact & social',
      fields: [
        { name: 'contactEmail', label: 'Public email', type: 'email', required: true },
        { name: 'phone', label: 'Phone', type: 'text', max: 30 },
        { name: 'address', label: 'Address', type: 'textarea', max: 300 },
        { name: 'linkedin', label: 'LinkedIn', type: 'url' },
        { name: 'youtube', label: 'YouTube', type: 'url' },
        { name: 'instagram', label: 'Instagram', type: 'url' },
        { name: 'twitter', label: 'X / Twitter', type: 'url' },
      ],
    },
    {
      title: 'Search engines (SEO)',
      fields: [
        { name: 'seoTitle', label: 'Default page title', type: 'text', max: 70 },
        { name: 'seoDescription', label: 'Default description', type: 'textarea', max: 170 },
        { name: 'seoKeywords', label: 'Keywords', type: 'text', max: 300 },
        { name: 'ogImage', label: 'Social sharing image (1200×630)', type: 'image' },
        { name: 'googleVerification', label: 'Google Search Console verification code', type: 'text', max: 100 },
      ],
    },
    {
      title: 'Home page',
      fields: [
        { name: 'heroVideo', label: 'Hero video', type: 'video', help: 'Plays muted on a loop behind the headline. MP4, landscape, under 20 MB (a 10–20 s loop is ideal).' },
        { name: 'heroPoster', label: 'Hero poster image', type: 'image', help: 'Shown while the video loads and on devices that do not play it. Use a frame from the video.' },
        { name: 'heroTitle', label: 'Headline', type: 'text', max: 80 },
        { name: 'heroHighlight', label: 'Headline (green part)', type: 'text', max: 40 },
        { name: 'heroButton', label: 'Button text', type: 'text', max: 40 },
        { name: 'industriesTitle', label: 'Industries heading', type: 'text', max: 80 },
        { name: 'industriesHighlight', label: 'Industries heading (green part)', type: 'text', max: 80 },
        { name: 'industriesIntro', label: 'Industries intro', type: 'textarea', max: 200 },
      ],
    },
    {
      title: 'Solutions page',
      fields: [
        { name: 'nsmaxIntro', label: 'NS-Max introduction', type: 'textarea', max: 400 },
        {
          name: 'nsmaxStats',
          label: 'NS-Max figures',
          type: 'objectList',
          max: 6,
          fields: [
            { name: 'value', label: 'Value', type: 'text', required: true, max: 20 },
            { name: 'label', label: 'Label', type: 'text', required: true, max: 40 },
          ],
        },
      ],
    },
    {
      title: 'Team page',
      fields: [
        { name: 'teamIntro', label: 'Introduction', type: 'textarea', max: 400 },
        { name: 'mission', label: 'Mission', type: 'textarea', max: 300 },
        { name: 'missionPoints', label: 'Mission points', type: 'list', max: 120 },
        { name: 'vision', label: 'Vision', type: 'textarea', max: 300 },
        { name: 'visionPoints', label: 'Vision points', type: 'list', max: 120 },
      ],
    },
    {
      title: 'Careers & quote form',
      fields: [
        { name: 'careersIntro', label: 'Careers introduction', type: 'textarea', max: 600 },
        { name: 'quoteIndustries', label: 'Quote form: industries', type: 'list', max: 60 },
        { name: 'quoteGases', label: 'Quote form: gases', type: 'list', max: 60 },
      ],
    },
  ],
};

export const settingsFields = () => SETTINGS_SCHEMA.sections.flatMap((s) => s.fields);

/* ------------------------------------------------------------------ validation */

const SAFE_URL = /^(https?:\/\/|mailto:|tel:)[^\s<>"']+$/i;
const LOCAL_ASSET = /^\/(?!\/)(?:[\w-]+\/)*[\w.\- ]+\.(?:jpe?g|png|webp|gif|avif)$/i;
const MEDIA_IMAGE = /^\/media\/[0-9a-f-]{36}\.(?:jpg|png|webp|gif)$/;
const MEDIA_VIDEO = /^\/media\/[0-9a-f-]{36}\.(?:mp4|webm)$/;
const LOCAL_VIDEO = /^\/(?!\/)(?:[\w-]+\/)*[\w.\- ]+\.(?:mp4|webm)$/i;
const MEDIA_PDF = /^\/media\/[0-9a-f-]{36}\.pdf$/;
const LOCAL_PDF = /^\/(?!\/)(?:[\w-]+\/)*[\w.\- ]+\.pdf$/i;
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const slugify = (s) =>
  String(s || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

const str = (v) => (v === undefined || v === null ? '' : String(v).replace(/\u0000/g, '').trim());

function coerce(field, raw) {
  const max = field.max || 300;
  if (raw === undefined && field.default !== undefined) return field.default;
  switch (field.type) {
    case 'boolean':
      return raw === true || raw === 'true' || raw === 1 || raw === 'on';
    case 'number': {
      if (raw === '' || raw === undefined || raw === null) return null;
      const n = Number(raw);
      if (!Number.isFinite(n)) throw new ValidationError(`${field.label} must be a number.`);
      return n;
    }
    case 'list': {
      const arr = Array.isArray(raw) ? raw : str(raw).split('\n');
      const out = arr.map((x) => str(x)).filter(Boolean);
      if (out.length > 50) throw new ValidationError(`${field.label}: at most 50 items.`);
      for (const x of out) if (x.length > max) throw new ValidationError(`${field.label}: each item must be at most ${max} characters.`);
      return out;
    }
    case 'objectList': {
      const arr = Array.isArray(raw) ? raw : [];
      if (arr.length > (field.max || 20)) throw new ValidationError(`${field.label}: at most ${field.max} items.`);
      return arr
        .filter((o) => o && typeof o === 'object')
        .map((o) => {
          const out = {};
          for (const sub of field.fields) out[sub.name] = coerce(sub, o[sub.name]);
          for (const sub of field.fields) if (sub.required && !out[sub.name]) throw new ValidationError(`${field.label}: “${sub.label}” is required.`);
          return out;
        });
    }
    default: {
      const v = str(raw);
      if (!v) return '';
      if (field.type === 'markdown' || field.type === 'textarea') {
        if (v.length > max) throw new ValidationError(`${field.label} must be at most ${max} characters.`);
        return v;
      }
      const single = v.replace(/[\r\n]+/g, ' ');
      if (single.length > max) throw new ValidationError(`${field.label} must be at most ${max} characters.`);
      if (field.type === 'url' && !SAFE_URL.test(single)) throw new ValidationError(`${field.label} must start with https://`);
      if (field.type === 'email' && !EMAIL.test(single)) throw new ValidationError(`${field.label} is not a valid email.`);
      if (field.type === 'date' && !(DATE.test(single) && !Number.isNaN(Date.parse(single)))) throw new ValidationError(`${field.label} must be a date.`);
      if (field.type === 'image' && !(MEDIA_IMAGE.test(single) || (LOCAL_ASSET.test(single) && !single.includes('..'))))
        throw new ValidationError(`${field.label}: choose an image from the media library.`);
      if (field.type === 'video' && !(MEDIA_VIDEO.test(single) || (LOCAL_VIDEO.test(single) && !single.includes('..'))))
        throw new ValidationError(`${field.label}: choose a video from the media library.`);
      if (field.type === 'file' && !(MEDIA_PDF.test(single) || (LOCAL_PDF.test(single) && !single.includes('..'))))
        throw new ValidationError(`${field.label}: upload a PDF.`);
      if (field.type === 'select' && field.options && !field.options.includes(single))
        throw new ValidationError(`${field.label}: choose one of the options.`);
      if (field.type === 'slug') return slugify(single);
      if (field.pattern && !new RegExp(field.pattern).test(single)) throw new ValidationError(`${field.label} has the wrong format.`);
      return single;
    }
  }
}

/** Whitelist + coerce + check. Unknown keys (incl. __proto__) are dropped. */
export function validate(fields, input, { partial = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ValidationError('Invalid data.');
  const out = {};
  for (const f of fields) {
    if (partial && !Object.prototype.hasOwnProperty.call(input, f.name)) continue;
    const v = coerce(f, input[f.name]);
    if (f.required && (v === '' || v === null || (Array.isArray(v) && !v.length))) throw new ValidationError(`${f.label} is required.`);
    out[f.name] = v;
  }
  return out;
}

export { ValidationError };
