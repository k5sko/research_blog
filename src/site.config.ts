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
  title: 'Neural Mechanics',
  subtitle: 'Explanatory essays and visual notes on the science of deep learning.',
  description:
    'A research publication exploring training dynamics, representations, and the mechanics of neural networks.',
  author: 'Your Name',
  // Update this to your GitHub Pages URL or custom domain
  url: 'https://username.github.io',
  githubRepo: 'https://github.com/username/neural_mechanics_blog',
  citationVenue: 'Neural Mechanics',
};
