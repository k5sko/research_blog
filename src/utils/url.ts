/**
 * Prefix an internal path with Astro's BASE_URL so links work seamlessly
 * both at root (custom domain) and under a GitHub Pages subpath (/repo-name/).
 */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${normalizedBase}${cleanPath}`;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function estimateReadingTime(markdownBody: string): number {
  const words = markdownBody
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/[#*_`[\]()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function generatePostBibtex(opts: {
  slug: string;
  title: string;
  authors: { name: string }[];
  date: Date;
  url: string;
  venue: string;
  citationKey?: string;
}): string {
  const year = opts.date.getUTCFullYear();
  const firstAuthorLast = (opts.authors[0]?.name.trim().split(/\s+/).pop() || 'author')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const slugShort = opts.slug
    .replace(/[^a-zA-Z0-9]+/g, '')
    .slice(0, 18)
    .toLowerCase();
  const key = opts.citationKey || `${firstAuthorLast}${year}${slugShort}`;
  const authorStr = opts.authors.map((a) => a.name).join(' and ');

  return `@article{${key},
  author  = {${authorStr}},
  title   = {${opts.title}},
  journal = {${opts.venue}},
  year    = {${year}},
  url     = {${opts.url}}
}`;
}
