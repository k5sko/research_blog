import { defineConfig, passthroughImageService } from 'astro/config';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkDirective from 'remark-directive';
import rehypeKatex from 'rehype-katex';
import rehypeSlug from 'rehype-slug';

import { remarkEquations } from './src/plugins/remark-equations.mjs';
import { remarkScientificDirectives } from './src/plugins/remark-scientific-directives.mjs';
import { remarkCitations } from './src/plugins/remark-citations.mjs';
import { rehypeSidenotes } from './src/plugins/rehype-sidenotes.mjs';

// SITE_URL and BASE_PATH are automatically injected by the GitHub Pages workflow
// (or can be set locally for testing subpath deployments).
const site = process.env.SITE_URL || 'https://username.github.io';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  image: {
    service: passthroughImageService(),
  },
  markdown: {
    syntaxHighlight: 'shiki',
    shikiConfig: {
      theme: 'github-light',
      wrap: false,
    },
    remarkPlugins: [
      remarkGfm,
      remarkMath,
      remarkDirective,
      remarkScientificDirectives,
      remarkEquations,
      remarkCitations,
    ],
    rehypePlugins: [
      rehypeSlug,
      [
        rehypeKatex,
        {
          strict: 'ignore',
          trust: true,
        },
      ],
      rehypeSidenotes,
    ],
  },
});
