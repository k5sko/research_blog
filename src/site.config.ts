export interface SiteConfig {
  title: string;
  subtitle: string;
  description: string;
  author: string;
  url: string;
  githubRepo?: string;
  citationVenue?: string;
}

export const SITE: SiteConfig = {
  title: 'Arihant Kaul\'s Blog',
  author: 'Arihant Kaul',
  // Update this to your GitHub Pages URL or custom domain
  url: 'https://k5sko.github.io',
  githubRepo: 'https://github.com/k5sko/research_blog',
  citationVenue: 'Arihant Kaul\'s Blog',
};
