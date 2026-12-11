import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const authorSchema = z.object({
  name: z.string(),
  url: z.string().url().optional(),
  affiliation: z.string().optional(),
  affiliationUrl: z.string().url().optional(),
});

const posts = defineCollection({
  loader: glob({
    // Supports folder-per-post (my-post/index.md) as well as flat files (my-post.md),
    // while ignoring any folder or file prefixed with "_" (e.g. _template/).
    pattern: ['**/*.md', '!**/_*/**', '!**/_*.md'],
    base: './src/content/posts',
    generateId: ({ entry }) =>
      entry
        .replace(/\/index\.md$/i, '')
        .replace(/\.md$/i, ''),
  }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    authors: z.array(authorSchema).default([{ name: 'Your Name' }]),
    tags: z.array(z.string()).default([]),
    /** Optional path to a BibTeX file relative to the post folder or workspace root */
    bibliography: z.string().optional(),
    /** Optional PDF / arXiv / code links displayed in the byline */
    links: z
      .array(
        z.object({
          label: z.string(),
          url: z.string(),
        }),
      )
      .optional(),
    /** Optional thumbnail / preview image path */
    thumbnail: z.string().optional(),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    /** Custom BibTeX citation key override for citing this post */
    citationKey: z.string().optional(),
  }),
});

export const collections = { posts };
