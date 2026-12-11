---
title: "Gradient Descent at the Edge of Stability"
subtitle: "A visual, pure-Markdown walkthrough of optimization dynamics, progressive sharpening, and self-stabilization."
description: "An introductory essay exploring why full-batch gradient descent routinely operates right at the stability threshold 2/η—plus a live tour of every scientific publishing feature in this site."
date: 2026-12-10
authors:
  - name: "Your Name"
    url: "https://github.com/username"
    affiliation: "Neural Mechanics Lab"
tags:
  - Optimization
  - Learning Mechanics
  - Dynamics
links:
  - label: "GitHub"
    url: "https://github.com/username/neural_mechanics_blog"
featured: true
---

Classical optimization theory views gradient descent through the lens of convex quadratics: pick a learning rate $\eta$ safely below the inverse smoothness constant, and the loss decreases monotonically along every step. Yet real neural networks violate this textbook story almost immediately [@cohen2021eos; @lewkowycz2020catapult]. Instead of staying comfortably inside the smooth regime, training drives the top curvature eigenvalue—the *sharpness*—upward until it collides with the stability boundary $2/\eta$, where it hovers for the remainder of training[^progressive].

[^progressive]: Cohen et al. term this two-phase phenomenon **progressive sharpening** followed by the **Edge of Stability** (EoS). Remarkably, training loss continues to decrease over long timescales even while oscillating non-monotonically from step to step.

:::figure{width="outset" caption="Schematic of the two-phase sharpness trajectory during full-batch gradient descent. This SVG lives right beside index.md in the post's own directory."}
![Two phases of sharpness: Progressive Sharpening followed by Edge of Stability](./sharpness-regimes.svg)
:::

This sample article demonstrates how to write Distill- and Learning-Mechanics-style scientific essays in **pure Markdown**, complete with colocated figures and bibliographies, numbered LaTeX equations, BibTeX hover citations, margin sidenotes, theorem environments, and interactive client-side widgets that deploy statically to GitHub Pages [@olah2017distill; @simon2024learningmechanics].

## From Convex Quadratics to the Stability Threshold

Consider minimizing a twice-differentiable objective $\mathcal{L}: \mathbb{R}^p \to \mathbb{R}$ via gradient descent with fixed step size $\eta > 0$:

$$
\theta_{t+1} = \theta_t - \eta \nabla \mathcal{L}(\theta_t)
\label{eq:gd-update}
$$

Expanding $\mathcal{L}$ to second order around a local reference point $\theta^\star$ with Hessian $H = \nabla^2 \mathcal{L}(\theta^\star)$ reveals how each eigenmode evolves independently. Letting $u_i$ denote the $i$-th unit eigenvector of $H$ with eigenvalue $\lambda_i$, the projection $z_i(t) = u_i^\top (\theta_t - \theta^\star)$ obeys the scalar recurrence

$$
z_i(t+1) = (1 - \eta \lambda_i)\, z_i(t).
\label{eq:eigenmode}
$$

:::definition[Sharpness]
For a twice-differentiable loss $\mathcal{L}(\theta)$, the **sharpness** at parameter vector $\theta$ is the largest eigenvalue of the Hessian:
$$
S(\theta) \triangleq \lambda_{\max}\!\left(\nabla^2 \mathcal{L}(\theta)\right).
$$
:::

From Eq. \eqref{eq:eigenmode}, convergence of the quadratic model requires $|1 - \eta \lambda_i| < 1$ for every eigenmode $i$. Because $\lambda_{\max}$ sets the tightest constraint, we immediately obtain the classical stability criterion.

:::theorem[Quadratic Stability Threshold]
On a convex quadratic objective with Hessian $H \succeq 0$, gradient descent \eqref{eq:gd-update} converges from any initialization if and only if
$$
\eta < \frac{2}{\lambda_{\max}(H)} \quad \Longleftrightarrow \quad S(\theta) < \frac{2}{\eta}.
\label{eq:stability-bound}
$$
:::

:::proof
Diagonalizing $H = U \Lambda U^\top$ decouples \eqref{eq:gd-update} into $p$ independent linear recurrences \eqref{eq:eigenmode}. Each coordinate satisfies $|z_i(t)| = |1 - \eta \lambda_i|^t |z_i(0)|$, which vanishes as $t \to \infty$ if and only if $-1 < 1 - \eta \lambda_i < 1$, i.e., $0 < \eta \lambda_i < 2$ for all positive eigenvalues $\lambda_i$. Taking the maximum over $i$ yields \eqref{eq:stability-bound}.
:::

## Interactive Exploration: Inside the Valley

When the landscape is even slightly non-quadratic—for example, a stiffened valley $\mathcal{L}(\theta_1, \theta_2) = \frac{1}{2} a \theta_1^2 + \frac{c}{4} \theta_1^4 + \frac{1}{2} b \theta_2^2$—higher-order terms couple the oscillating steep direction $\theta_1$ to the local curvature $S(\theta) = a + 3c\theta_1^2$. Use the interactive widget below (embedded directly from pure Markdown via `:::widget`) to sweep $\eta$ across all three regimes and drag the orange starting point.

:::widget{name="edge-of-stability" width="page" eta="0.39" curvature="5.0" steps="45" caption="Interactive 2D optimization valley. Try clicking the three regime presets or dragging the starting point (orange dot) to watch how oscillations along the steep θ₁ direction interact with the stability threshold 2/η."}
:::

:::margin
**Try this:** Select *Edge of Stability* and slowly nudge $\eta$ upward. Notice how the trajectory bounces rapidly across the steep walls while still drifting steadily toward zero along the flat $\theta_2$ direction.
:::

> [!TIP]
> Notice that this entire interactive Canvas visualization requires **no backend server**—it compiles into a static JavaScript bundle and runs directly inside GitHub Pages.

## Why Doesn't Gradient Descent Explode?

In deep networks, third- and fourth-order derivatives of the loss prevent unbounded blow-up when $S(\theta_t)$ crosses $2/\eta$ [@damian2023selfstabilization]. Once the iterate begins oscillating along the top Hessian eigenvector $u_1$, the average squared displacement $\mathbb{E}[\langle \theta_t - \theta^\star, u_1 \rangle^2]$ generates a drift proportional to $-\nabla S(\theta)$—pushing parameters *downhill in sharpness* back toward the $2/\eta$ boundary[^third-order].

[^third-order]: More precisely, Damian et al. [@damian2023selfstabilization] show that the effective dynamics restrict gradient descent to the manifold $S(\theta) = 2/\eta$, yielding a projected gradient flow on the loss subject to the sharpness constraint.

Comparing regimes side by side clarifies how strongly this behavior departs from linear-network or gradient-flow approximations [@saxe2014exact]:

| Regime | Condition | Short-Term Loss | Sharpness Trajectory |
| :--- | :--- | :--- | :--- |
| **Gradient Flow** | $\eta \ll 2/S(\theta)$ | Strictly decreasing | Smoothly increases (progressive sharpening) |
| **Edge of Stability** | $S(\theta) \approx 2/\eta$ | Oscillatory, downward trend | Hovering around $2/\eta$ via self-stabilization |
| **Divergent** | $\eta \gg 2/S(\theta)$ | Explodes rapidly | Leaves the local basin |

## Minimal Reproducible Experiment

Here is a compact PyTorch-style loop for logging both the training loss and the top Hessian eigenvalue via power iteration:

```python
import torch

def top_hessian_eigenvalue(loss_fn, params, n_iters=15):
    """Estimate sharpness λ_max(∇²L) via power iteration on Hessian-vector products."""
    loss = loss_fn()
    grads = torch.autograd.grad(loss, params, create_graph=True)
    v = [torch.randn_like(p) for p in params]

    def normalize(vecs):
        norm = torch.sqrt(sum((u * u).sum() for u in vecs)) + 1e-12
        return [u / norm for u in vecs]

    v = normalize(v)
    eigval = 0.0
    for _ in range(n_iters):
        gv = sum((g * u).sum() for g, u in zip(grads, v))
        hv = torch.autograd.grad(gv, params, retain_graph=True)
        eigval = sum((u * h).sum() for u, h in zip(v, hv)).item()
        v = normalize([h.detach() for h in hv])
    return eigval
```

:::note[Writing Your Own Posts]
To add a new article, copy the `src/content/posts/_template/` directory to `src/content/posts/my-new-post/`. Keep `index.md`, post-specific `references.bib`, local images (`./diagram.svg`), and optional post-local widgets (`widgets/my-widget.ts`) all neatly together in that folder.
:::
