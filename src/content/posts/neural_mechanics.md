---
# Copy this file to `src/content/posts/your-slug.md` (remove the leading `_` so it publishes).
# Files starting with `_` are automatically ignored by Astro.
title: "Symmetry and Conservation in Neural Networks (and How the Real World Breaks Them)"
subtitle: "A concise one-sentence deck displayed beneath the title."
description: "Noether's Theorem and Conservation of Quantities in Neural Network Training with SGD"
date: 2026-12-10
updated: 2026-12-12
authors:
  - name: "Arihant Kaul"
    url: "https://github.com/k5sko"
    affiliation: "UC Berkeley"
    # affiliationUrl: "https://example.edu"
tags:
  - Topic One
  - Topic Two
# Optional: path to a post-specific BibTeX file (defaults to ./references.bib or src/data/references.bib)
# bibliography: ./references.bib
# Optional links shown as chips under the Published column
links:
  - label: "Code"
    url: "https://github.com/username/repo"
# Set draft: true while writing to keep it hidden from production builds
draft: false
# Optional custom BibTeX key for the "Reuse & Citation" block at the bottom
# citationKey: "yourname2026slug"
---

Start your introduction here. Inline math uses single dollars like $\theta \in \mathbb{R}^p$, BibTeX citations use `[@key]` such as [@cohen2021eos], and margin sidenotes use standard Markdown footnotes[^example-note].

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

## Section Two: Callouts, Margin Notes & Figures

:::note[Takeaway]
Use `:::note`, `:::tip`, `:::warning`, `:::caution`, or standard GitHub alerts like `> [!TIP]`.
:::

:::margin
Unnumbered commentary can be placed in the right margin with `:::margin`.
:::

Wide figures use Distill layout widths (`body`, `outset`, `page`, `screen`, `gutter`):

```markdown
:::figure{width="page" caption="Describe your figure here."}
![Alt text](/images/your-figure.png)
:::
```

Interactive client-side widgets registered in `src/widgets/registry.ts` embed straight from Markdown:

:::widget{name="edge-of-stability" width="page" eta="0.39" curvature="5.0" steps="45" caption="Interactive widget example."}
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
