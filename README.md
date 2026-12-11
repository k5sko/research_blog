# Neural Mechanics Blog

A lightweight, pure-Markdown scientific publishing template inspired by [Distill](https://distill.pub) and [Learning Mechanics](https://learningmechanics.pub), built with **Astro** and ready for zero-setup static deployment on **GitHub Pages** (including interactive client-side widgets).

## Quick Start

```bash
pnpm install
pnpm dev       # Start local dev server at http://localhost:4321
pnpm build     # Build static site into dist/
pnpm preview   # Preview the production build locally
```

## Deploy to GitHub Pages (2 clicks)

1. Push this repository to GitHub (on branch `main`).
2. In your GitHub repo, open **Settings → Pages** and set **Source** to **GitHub Actions**.

Every push to `main` runs `.github/workflows/deploy.yml`, automatically detects your repository subpath or custom domain, builds `dist/`, and publishes your site—including all interactive JavaScript/Canvas widgets.

Update site title, subtitle, author, and links in `src/site.config.ts`.

---

## Pure Markdown Authoring Guide

Each article lives in its own subdirectory under `src/content/posts/<slug>/` so you can keep the prose, post-specific `references.bib`, local images, and optional custom interactive widgets together:

```text
src/content/posts/my-new-post/
├── index.md              # The article in pure Markdown
├── references.bib        # Optional post-local BibTeX (auto-loaded, merges with src/data/references.bib)
├── my-diagram.svg        # Local images referenced as ![Alt](./my-diagram.svg)
└── widgets/
    └── demo.ts           # Optional post-local widget (auto-registered!)
```

To start a new article, copy the starter folder (any folder starting with `_` is ignored by builds):

```bash
cp -r src/content/posts/_template src/content/posts/my-new-post
```

Frontmatter in `index.md`:

```markdown
---
title: "My Essay Title"
subtitle: "A concise deck shown beneath the title."
description: "Short summary shown on the homepage and meta tags."
date: 2026-12-10
authors:
  - name: "Ada Lovelace"
    url: "https://example.com"
    affiliation: "Analytical Engine Lab"
tags: ["Dynamics", "Theory"]
# Optional: path to a post-specific .bib file (defaults to ./references.bib or src/data/references.bib)
# bibliography: ./my-refs.bib
---
```

### 1. LaTeX Math & Numbered Equations (KaTeX)

Inline math uses `$ ... $`, and display equations use `$$ ... $$`. Add `\label{eq:name}` inside any display equation to auto-number it and cross-reference it with `\eqref{eq:name}`:

```markdown
$$
\theta_{t+1} = \theta_t - \eta \nabla \mathcal{L}(\theta_t)
\label{eq:gd}
$$

As shown in Eq. \eqref{eq:gd}, ...
```

### 2. BibTeX Citations (`[@key]`)

Add entries to `src/data/references.bib` (or a `references.bib` file next to your post) and cite them inline:

```markdown
Neural networks often train at the edge of stability [@cohen2021eos; @damian2023selfstabilization].
```

Citations automatically get:
- Numbered inline links (`[1, 2]`)
- Distill-style hover preview cards (title, authors, venue, year, paper link)
- An auto-generated **References** section at the bottom of the post

### 3. Distill Margin Sidenotes & Asides

Standard Markdown footnotes automatically float into the right margin on desktop and expand cleanly inline on mobile/tablet:

```markdown
Sharpness hovers near $2/\eta$ throughout training[^eos].

[^eos]: Even though step-to-step loss oscillates non-monotonically.
```

For unnumbered margin commentary:

```markdown
:::margin
A short side remark that sits in the right margin.
:::
```

### 4. Theorems, Proofs & Callout Boxes

```markdown
:::theorem[Stability Threshold]
Gradient descent converges on a quadratic iff $\eta < 2/\lambda_{\max}(H)$.
:::

:::proof
Diagonalize $H$ into independent scalar modes.
:::

:::note[Intuition]
Also supports `:::tip`, `:::warning`, `:::caution`, `:::definition`, `:::lemma`, `:::proposition`, `:::remark`, and GitHub alerts like `> [!TIP]`.
:::
```

### 5. Wide / Full-Bleed Colocated Figures

Put images right inside your post's folder and use Distill's layout widths (`body`, `outset`, `page`, `screen`, `gutter`) directly from Markdown:

```markdown
:::figure{width="page" caption="Phase portrait across learning rates."}
![Phase portrait](./phase-portrait.png)
:::
```

### 6. Interactive Widgets (Pure Static on GitHub Pages)

Embed any registered interactive widget straight from pure Markdown:

```markdown
:::widget{name="edge-of-stability" width="page" eta="0.39" caption="Drag the starting point or sweep η."}
:::
```

To create a new widget:
- **Post-local widget (zero registration needed):** Create `src/content/posts/<slug>/widgets/my-widget.ts` with `export default function (container: HTMLElement, props: Record<string, string>) { ... }`, then embed `:::widget{name="my-widget"} :::` in that post's `index.md`.
- **Shared widget:** Add a module in `src/widgets/my-widget.ts` and register it in `src/widgets/registry.ts`.

## Project Structure

```text
├── .github/workflows/deploy.yml   # Automatic GitHub Pages deployment
├── src/
│   ├── content/posts/             # Pure Markdown blog posts (.md)
│   ├── data/references.bib        # Shared BibTeX references
│   ├── layouts/                   # Base & Distill article layouts
│   ├── pages/                     # Home, post detail, and About pages
│   ├── plugins/                   # Remark/Rehype plugins (BibTeX, equations, sidenotes, directives)
│   ├── scripts/article.ts         # TOC scrollspy, copy buttons, sidenote spacing, widget loader
│   ├── styles/distill.css         # Distill multi-column grid & typography
│   ├── widgets/                   # Client-side interactive visualizations
│   └── site.config.ts             # Site title, author, URL, metadata
└── astro.config.mjs
```
