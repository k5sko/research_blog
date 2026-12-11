---
# Copy the entire `_template/` directory to `src/content/posts/your-slug/`:
#   cp -r src/content/posts/_template src/content/posts/my-new-post
# Any directory or file starting with `_` is automatically ignored by Astro.
title: "Your Article Title"
subtitle: "A concise one-sentence deck displayed beneath the title."
description: "Short summary used on the homepage card and HTML meta description."
date: 2026-12-10
# updated: 2026-12-12
authors:
  - name: "Your Name"
    url: "https://github.com/username"
    affiliation: "Your Lab / Institution"
    # affiliationUrl: "https://example.edu"
tags:
  - Topic One
  - Topic Two
# `references.bib` in this same folder is auto-loaded (and falls back to src/data/references.bib).
# Optional links shown as chips under the Published column:
links:
  - label: "Code"
    url: "https://github.com/username/repo"
# Set draft: true while writing to keep it hidden from production builds
draft: false
# Optional custom BibTeX key for the "Reuse & Citation" block at the bottom
# citationKey: "yourname2026slug"
---

Start your introduction here. Inline math uses single dollars like $\theta \in \mathbb{R}^p$, BibTeX citations use `[@key]` from this folder's `references.bib` (or the shared `src/data/references.bib`) such as [@example2026], and margin sidenotes use standard Markdown footnotes[^example-note].

[^example-note]: Sidenotes float cleanly into the right margin on desktop and expand inline on mobile. They support **formatting**, links, and inline math like $\eta < 2/\lambda_{\max}$.

## Section One: Equations & Environments

Display equations with `\label{...}` are automatically numbered and can be cross-referenced with `\eqref{...}`:

$$
\theta_{t+1} = \theta_t - \eta \nabla \mathcal{L}(\theta_t)
\label{eq:update}
$$

As shown in Eq. \eqref{eq:update}, you can also add theorem, definition, lemma, proposition, remark, and proof environments:

:::definition[Key Quantity]
Define the quantity of interest here, e.g., $S(\theta) \triangleq \lambda_{\max}(\nabla^2 \mathcal{L}(\theta))$.
:::

:::theorem[Main Result]
State your theorem here referencing Eq. \eqref{eq:update}.
:::

:::proof
Write the proof here. A QED symbol is added automatically at the end.
:::

## Section Two: Colocated Figures, Widgets & Callouts

Put images right next to `index.md` inside this post's folder and embed them with relative paths inside a Distill-width `:::figure` (`body`, `outset`, `page`, `screen`, `gutter`):

```markdown
:::figure{width="outset" caption="Describe your figure here."}
![Alt text](./my-diagram.svg)
:::
```

Put post-specific interactive widgets in `widgets/<name>.ts` inside this post's folder (auto-discovered!) or use a shared widget from `src/widgets/`:

:::widget{name="edge-of-stability" width="page" eta="0.39" curvature="5.0" steps="45" caption="Interactive widget example."}
:::

:::note[Takeaway]
Use `:::note`, `:::tip`, `:::warning`, `:::caution`, or standard GitHub alerts like `> [!TIP]`.
:::

:::margin
Unnumbered commentary can be placed in the right margin with `:::margin`.
:::

## Section Three: Code & Tables

```python
def hello_mechanics(x):
    return x ** 2
```

| Column A | Column B | Column C |
| :--- | :--- | :--- |
| Row 1 | Value | Note |
| Row 2 | Value | Note |
