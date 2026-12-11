/**
 * Interactive Widget: Gradient Descent & the Edge of Stability
 *
 * Demonstrates GD dynamics on a non-quadratic 2D valley:
 *   L(x, y) = 0.5 * a * x^2 / (1 + c * x^2) + 0.5 * b * y^2
 * or progressive sharpening / flattening valley where step size η relative to 2 / λ_max
 * governs smooth convergence, Edge-of-Stability oscillation, or divergence.
 */

export function mountEdgeOfStability(
  container: HTMLElement,
  props: Record<string, string>,
): void {
  const initialEta = clamp(parseFloat(props.eta || '0.42'), 0.05, 0.72);
  const initialA = clamp(parseFloat(props.curvature || '5.0'), 2.0, 9.0);

  let eta = initialEta;
  let curvatureA = initialA;
  let steps = clamp(parseInt(props.steps || '45', 10), 15, 100);
  let x0 = 1.65;
  let y0 = 1.55;

  const b = 0.65; // Shallow direction curvature
  const quartic = 0.35; // Slight anharmonic stiffening so oscillations stay bounded near EoS

  function loss(x: number, y: number): number {
    return 0.5 * curvatureA * x * x + 0.25 * quartic * x * x * x * x + 0.5 * b * y * y;
  }

  function grad(x: number, y: number): [number, number] {
    return [curvatureA * x + quartic * x * x * x, b * y];
  }

  function sharpness(x: number): number {
    // Largest eigenvalue of Hessian along steep x-direction: d²L/dx² = a + 3 c x²
    return Math.max(curvatureA + 3 * quartic * x * x, b);
  }

  function simulate() {
    const pts: { x: number; y: number; loss: number; sharp: number }[] = [];
    let x = x0;
    let y = y0;
    let diverged = false;

    for (let t = 0; t <= steps; t++) {
      const l = loss(x, y);
      const s = sharpness(x);
      pts.push({ x, y, loss: l, sharp: s });
      const [gx, gy] = grad(x, y);
      const nx = x - eta * gx;
      const ny = y - eta * gy;
      if (!Number.isFinite(nx) || !Number.isFinite(ny) || Math.abs(nx) > 12 || Math.abs(ny) > 12) {
        diverged = true;
        break;
      }
      x = nx;
      y = ny;
    }

    return { pts, diverged };
  }

  container.innerHTML = `
    <div class="eos-widget">
      <div class="eos-toolbar">
        <div class="eos-presets">
          <button type="button" class="eos-preset" data-preset="stable">Stable (&eta; &lt; 2/&lambda;)</button>
          <button type="button" class="eos-preset" data-preset="eos">Edge of Stability (&eta; &approx; 2/&lambda;)</button>
          <button type="button" class="eos-preset" data-preset="unstable">Diverging (&eta; &gt; 2/&lambda;)</button>
        </div>
        <div class="eos-status" data-role="status"></div>
      </div>

      <div class="eos-canvases">
        <div class="eos-panel">
          <div class="eos-panel-title">Loss Landscape &amp; Trajectory <span class="eos-hint">(drag start point)</span></div>
          <canvas data-role="contour" width="440" height="300"></canvas>
        </div>
        <div class="eos-panel">
          <div class="eos-panel-title">Loss &amp; Sharpness vs. Stability Threshold 2/&eta;</div>
          <canvas data-role="curves" width="440" height="300"></canvas>
        </div>
      </div>

      <div class="eos-controls">
        <label class="eos-control">
          <span>Step size <strong>&eta;</strong> = <code data-role="eta-val"></code></span>
          <input type="range" min="0.05" max="0.72" step="0.005" value="${eta}" data-role="eta-slider" />
        </label>
        <label class="eos-control">
          <span>Valley curvature <strong>a</strong> = <code data-role="a-val"></code></span>
          <input type="range" min="2.0" max="9.0" step="0.1" value="${curvatureA}" data-role="a-slider" />
        </label>
        <label class="eos-control">
          <span>Iterations <strong>T</strong> = <code data-role="t-val"></code></span>
          <input type="range" min="15" max="90" step="1" value="${steps}" data-role="t-slider" />
        </label>
      </div>
    </div>
  `;

  injectStyles();

  const contourCanvas = container.querySelector<HTMLCanvasElement>('[data-role="contour"]')!;
  const curvesCanvas = container.querySelector<HTMLCanvasElement>('[data-role="curves"]')!;
  const etaSlider = container.querySelector<HTMLInputElement>('[data-role="eta-slider"]')!;
  const aSlider = container.querySelector<HTMLInputElement>('[data-role="a-slider"]')!;
  const tSlider = container.querySelector<HTMLInputElement>('[data-role="t-slider"]')!;
  const etaVal = container.querySelector<HTMLElement>('[data-role="eta-val"]')!;
  const aVal = container.querySelector<HTMLElement>('[data-role="a-val"]')!;
  const tVal = container.querySelector<HTMLElement>('[data-role="t-val"]')!;
  const statusEl = container.querySelector<HTMLElement>('[data-role="status"]')!;

  // Coordinate mapping for contour canvas
  const worldBounds = { xMin: -2.4, xMax: 2.4, yMin: -2.0, yMax: 2.0 };
  const toCanvasX = (wx: number, w: number) =>
    ((wx - worldBounds.xMin) / (worldBounds.xMax - worldBounds.xMin)) * w;
  const toCanvasY = (wy: number, h: number) =>
    h - ((wy - worldBounds.yMin) / (worldBounds.yMax - worldBounds.yMin)) * h;
  const toWorldX = (cx: number, w: number) =>
    worldBounds.xMin + (cx / w) * (worldBounds.xMax - worldBounds.xMin);
  const toWorldY = (cy: number, h: number) =>
    worldBounds.yMin + ((h - cy) / h) * (worldBounds.yMax - worldBounds.yMin);

  function render() {
    etaVal.textContent = eta.toFixed(3);
    aVal.textContent = curvatureA.toFixed(1);
    tVal.textContent = String(steps);

    const { pts, diverged } = simulate();
    const threshold = 2 / eta;
    const minSharp = curvatureA;
    const ratio = (eta * minSharp) / 2;

    if (diverged) {
      statusEl.textContent = `Diverged (η·λ₀ = ${(eta * minSharp).toFixed(2)} > 2)`;
      statusEl.dataset.state = 'danger';
    } else if (ratio >= 0.88) {
      statusEl.textContent = `Edge of Stability (2/η = ${threshold.toFixed(2)}, λ_min = ${minSharp.toFixed(1)})`;
      statusEl.dataset.state = 'warn';
    } else {
      statusEl.textContent = `Stable descent (2/η = ${threshold.toFixed(2)} > λ_max)`;
      statusEl.dataset.state = 'ok';
    }

    drawContour(contourCanvas, pts);
    drawCurves(curvesCanvas, pts, threshold);
  }

  function drawContour(
    canvas: HTMLCanvasElement,
    pts: { x: number; y: number; loss: number; sharp: number }[],
  ) {
    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || 440;
    const cssH = 290;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.height = `${cssH}px`;

    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cssW, cssH);

    // Draw level sets (elliptical/quartic contours)
    const levels = [0.12, 0.35, 0.75, 1.4, 2.4, 4.0, 6.5, 10.0, 15.0];
    ctx.lineWidth = 1;
    for (let li = 0; li < levels.length; li++) {
      const L = levels[li];
      ctx.strokeStyle = li % 2 === 0 ? '#dbe5ee' : '#eaf0f6';
      ctx.beginPath();
      const samples = 140;
      let started = false;
      for (let i = 0; i <= samples; i++) {
        const theta = (i / samples) * Math.PI * 2;
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        // Solve 0.25*quartic*(r c)^4 + 0.5*(a c^2 + b s^2)*r^2 = L for r^2
        const A = 0.25 * quartic * Math.pow(c, 4);
        const B = 0.5 * (curvatureA * c * c + b * s * s);
        let r2: number;
        if (A < 1e-8) {
          r2 = L / B;
        } else {
          r2 = (-B + Math.sqrt(B * B + 4 * A * L)) / (2 * A);
        }
        const r = Math.sqrt(Math.max(0, r2));
        const px = toCanvasX(r * c, cssW);
        const py = toCanvasY(r * s, cssH);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Axes through origin
    ctx.strokeStyle = '#e5e7eb';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(toCanvasX(0, cssW), 0);
    ctx.lineTo(toCanvasX(0, cssW), cssH);
    ctx.moveTo(0, toCanvasY(0, cssH));
    ctx.lineTo(cssW, toCanvasY(0, cssH));
    ctx.stroke();
    ctx.setLineDash([]);

    // Minimum marker
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(toCanvasX(0, cssW), toCanvasY(0, cssH), 3.5, 0, Math.PI * 2);
    ctx.fill();

    // GD trajectory
    ctx.strokeStyle = '#145374';
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const px = toCanvasX(p.x, cssW);
      const py = toCanvasY(p.y, cssH);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Trajectory dots
    pts.forEach((p, idx) => {
      const px = toCanvasX(p.x, cssW);
      const py = toCanvasY(p.y, cssH);
      ctx.fillStyle = idx === 0 ? '#c2410c' : idx === pts.length - 1 ? '#0f766e' : '#145374';
      ctx.beginPath();
      ctx.arc(px, py, idx === 0 ? 5.5 : idx === pts.length - 1 ? 4.2 : 2.3, 0, Math.PI * 2);
      ctx.fill();
      if (idx === 0) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });

    // Axis labels
    ctx.fillStyle = '#64748b';
    ctx.font = '11px Inter, system-ui, sans-serif';
    ctx.fillText('θ₁ (steep)', cssW - 58, toCanvasY(0, cssH) - 6);
    ctx.fillText('θ₂ (flat)', toCanvasX(0, cssW) + 6, 15);
  }

  function drawCurves(
    canvas: HTMLCanvasElement,
    pts: { x: number; y: number; loss: number; sharp: number }[],
    threshold: number,
  ) {
    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || 440;
    const cssH = 290;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.height = `${cssH}px`;

    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { l: 42, r: 16, t: 18, b: 28 };
    const plotW = cssW - pad.l - pad.r;
    const midY = Math.round(cssH * 0.5);

    // Top subplot: Log Loss
    const topH = midY - pad.t - 18;
    const logLosses = pts.map((p) => Math.log10(Math.max(p.loss, 1e-6)));
    const minLog = Math.min(-3, ...logLosses);
    const maxLog = Math.max(1.2, ...logLosses);

    drawSubplotFrame(ctx, pad.l, pad.t, plotW, topH, 'log₁₀ L(θₜ)');
    ctx.strokeStyle = '#145374';
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach((_, idx) => {
      const px = pad.l + (idx / Math.max(1, steps)) * plotW;
      const py = pad.t + topH - ((logLosses[idx] - minLog) / (maxLog - minLog || 1)) * topH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Bottom subplot: Sharpness λ_max vs 2/η
    const botTop = midY + 14;
    const botH = cssH - botTop - pad.b;
    const maxSharp = Math.max(threshold * 1.25, ...pts.map((p) => p.sharp), curvatureA * 1.2);
    const minSharp = 0;

    drawSubplotFrame(ctx, pad.l, botTop, plotW, botH, 'Sharpness λ_max(θₜ)');

    // 2/η threshold dashed line
    const threshY = botTop + botH - ((threshold - minSharp) / (maxSharp - minSharp)) * botH;
    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.l, threshY);
    ctx.lineTo(pad.l + plotW, threshY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#c2410c';
    ctx.font = '600 10.5px Inter, system-ui, sans-serif';
    ctx.fillText(`2/η = ${threshold.toFixed(2)}`, pad.l + plotW - 64, Math.max(botTop + 12, threshY - 5));

    // Sharpness trajectory
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const px = pad.l + (idx / Math.max(1, steps)) * plotW;
      const py = botTop + botH - ((p.sharp - minSharp) / (maxSharp - minSharp)) * botH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // X-axis label
    ctx.fillStyle = '#64748b';
    ctx.font = '11px Inter, system-ui, sans-serif';
    ctx.fillText('Iteration t', pad.l + plotW / 2 - 24, cssH - 7);
  }

  function drawSubplotFrame(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
  ) {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#475569';
    ctx.font = '600 10.5px Inter, system-ui, sans-serif';
    ctx.fillText(title, x + 6, y + 13);
  }

  // Interactive dragging of starting point (x0, y0)
  let dragging = false;
  const updateStartFromEvent = (e: PointerEvent) => {
    const rect = contourCanvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    x0 = clamp(toWorldX(cx, rect.width), -2.2, 2.2);
    y0 = clamp(toWorldY(cy, rect.height), -1.85, 1.85);
    render();
  };

  contourCanvas.style.cursor = 'grab';
  contourCanvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    contourCanvas.setPointerCapture(e.pointerId);
    contourCanvas.style.cursor = 'grabbing';
    updateStartFromEvent(e);
  });
  contourCanvas.addEventListener('pointermove', (e) => {
    if (dragging) updateStartFromEvent(e);
  });
  contourCanvas.addEventListener('pointerup', () => {
    dragging = false;
    contourCanvas.style.cursor = 'grab';
  });

  // Slider events
  etaSlider.addEventListener('input', () => {
    eta = parseFloat(etaSlider.value);
    render();
  });
  aSlider.addEventListener('input', () => {
    curvatureA = parseFloat(aSlider.value);
    render();
  });
  tSlider.addEventListener('input', () => {
    steps = parseInt(tSlider.value, 10);
    render();
  });

  // Preset buttons
  container.querySelectorAll<HTMLButtonElement>('.eos-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.preset;
      if (preset === 'stable') {
        eta = clamp(1.1 / curvatureA, 0.05, 0.72);
      } else if (preset === 'eos') {
        eta = clamp(1.98 / curvatureA, 0.05, 0.72);
      } else if (preset === 'unstable') {
        eta = clamp(2.45 / curvatureA, 0.05, 0.72);
      }
      etaSlider.value = String(eta);
      render();
    });
  });

  const ro = new ResizeObserver(() => render());
  ro.observe(container);
  render();
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function injectStyles() {
  if (document.getElementById('eos-widget-styles')) return;
  const style = document.createElement('style');
  style.id = 'eos-widget-styles';
  style.textContent = `
    .eos-widget {
      font-family: var(--font-sans, system-ui, sans-serif);
      padding: 1rem 1.15rem 1.15rem;
      background: #f8fafc;
    }
    .eos-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.65rem;
      margin-bottom: 0.85rem;
    }
    .eos-presets {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }
    .eos-preset {
      font-family: inherit;
      font-size: 0.76rem;
      font-weight: 550;
      padding: 0.3rem 0.65rem;
      border-radius: 5px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .eos-preset:hover {
      border-color: #145374;
      color: #145374;
    }
    .eos-status {
      font-size: 0.76rem;
      font-weight: 600;
      padding: 0.24rem 0.6rem;
      border-radius: 999px;
      border: 1px solid transparent;
    }
    .eos-status[data-state="ok"] {
      background: #ecfdf5;
      color: #065f46;
      border-color: #a7f3d0;
    }
    .eos-status[data-state="warn"] {
      background: #fffbeb;
      color: #92400e;
      border-color: #fde68a;
    }
    .eos-status[data-state="danger"] {
      background: #fef2f2;
      color: #991b1b;
      border-color: #fecaca;
    }
    .eos-canvases {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.9rem;
    }
    .eos-panel {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 0.65rem 0.75rem 0.5rem;
    }
    .eos-panel-title {
      font-size: 0.77rem;
      font-weight: 650;
      color: #1e293b;
      margin-bottom: 0.45rem;
    }
    .eos-hint {
      font-weight: 400;
      color: #64748b;
    }
    .eos-panel canvas {
      display: block;
      width: 100%;
      touch-action: none;
    }
    .eos-controls {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.9rem;
      margin-top: 0.9rem;
      padding-top: 0.8rem;
      border-top: 1px solid #e2e8f0;
    }
    .eos-control {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      font-size: 0.79rem;
      color: #334155;
    }
    .eos-control input[type="range"] {
      width: 100%;
      accent-color: #145374;
    }
    @media (max-width: 780px) {
      .eos-canvases,
      .eos-controls {
        grid-template-columns: 1fr;
      }
    }
  `;
  document.head.appendChild(style);
}
