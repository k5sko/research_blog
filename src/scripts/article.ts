import { mountWidgets } from '../widgets/registry';

function initCopyButtons(): void {
  // 1. Wire explicit data-copy-target buttons (e.g., BibTeX)
  document.querySelectorAll<HTMLButtonElement>('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetId = btn.dataset.copyTarget;
      const el = targetId ? document.getElementById(targetId) : null;
      if (!el) return;
      await copyText(el.textContent || '', btn);
    });
  });

  // 2. Wrap every code block with a Copy button
  document.querySelectorAll<HTMLPreElement>('#article-content pre.astro-code').forEach((pre) => {
    if (pre.parentElement?.classList.contains('code-block-wrapper')) return;
    const wrapper = document.createElement('div');
    wrapper.className = 'code-block-wrapper';
    pre.parentNode?.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.textContent = 'Copy';
    btn.addEventListener('click', () => copyText(pre.textContent || '', btn));
    wrapper.appendChild(btn);
  });
}

async function copyText(text: string, btn: HTMLButtonElement): Promise<void> {
  const original = btn.textContent || 'Copy';
  try {
    await navigator.clipboard.writeText(text.trim());
    btn.textContent = 'Copied!';
    window.setTimeout(() => {
      btn.textContent = original;
    }, 1600);
  } catch {
    btn.textContent = 'Failed';
    window.setTimeout(() => {
      btn.textContent = original;
    }, 1600);
  }
}

function initTocScrollspy(): void {
  const tocLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]'));
  if (tocLinks.length === 0) return;

  const headingIds = tocLinks.map((a) => a.dataset.tocLink!).filter(Boolean);
  const headings = headingIds
    .map((id) => document.getElementById(id))
    .filter((el): el is HTMLElement => el !== null);

  if (headings.length === 0) return;

  const setActive = (id: string) => {
    tocLinks.forEach((link) => {
      link.classList.toggle('active', link.dataset.tocLink === id);
    });
  };

  const onScroll = () => {
    const offset = 120;
    let current = headings[0].id;
    for (const h of headings) {
      if (h.getBoundingClientRect().top <= offset) {
        current = h.id;
      } else {
        break;
      }
    }
    setActive(current);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function initCitationCards(): void {
  const cites = document.querySelectorAll<HTMLElement>('.distill-cite');
  if (cites.length === 0) return;

  cites.forEach((cite) => {
    const card = cite.querySelector<HTMLElement>('.cite-hover-card');
    if (!card) return;

    const clampCard = () => {
      card.style.left = '50%';
      card.style.transform = 'translateX(-50%)';
      const rect = card.getBoundingClientRect();
      const pad = 12;
      if (rect.left < pad) {
        card.style.transform = `translateX(calc(-50% + ${pad - rect.left}px))`;
      } else if (rect.right > window.innerWidth - pad) {
        card.style.transform = `translateX(calc(-50% - ${rect.right - (window.innerWidth - pad)}px))`;
      }
    };

    cite.addEventListener('mouseenter', clampCard);
    cite.addEventListener('focusin', clampCard);

    // On touch devices, tapping toggles the hover card cleanly
    cite.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('.cite-hover-card')) return;
      if (window.matchMedia('(hover: none)').matches) {
        e.preventDefault();
        const wasOpen = cite.classList.contains('open');
        cites.forEach((c) => c.classList.remove('open'));
        if (!wasOpen) {
          cite.classList.add('open');
          clampCard();
        }
      }
    });
  });

  document.addEventListener('click', (e) => {
    if (!(e.target as HTMLElement).closest('.distill-cite')) {
      cites.forEach((c) => c.classList.remove('open'));
    }
  });
}

function layoutSidenotes(): void {
  const sidenotes = Array.from(document.querySelectorAll<HTMLElement>('#article-content .sidenote'));
  if (sidenotes.length === 0) return;

  // Reset inline margin adjustments first
  sidenotes.forEach((sn) => {
    sn.style.marginTop = '';
  });

  if (window.innerWidth <= 1020) return;

  let prevBottom = -Infinity;
  const minGap = 14;

  for (const sn of sidenotes) {
    const rect = sn.getBoundingClientRect();
    const topDoc = rect.top + window.scrollY;
    if (topDoc < prevBottom + minGap) {
      const shift = prevBottom + minGap - topDoc;
      const currentMargin = parseFloat(getComputedStyle(sn).marginTop) || 0;
      sn.style.marginTop = `${currentMargin + shift}px`;
      prevBottom = topDoc + shift + rect.height;
    } else {
      prevBottom = topDoc + rect.height;
    }
  }
}

function init(): void {
  initCopyButtons();
  initTocScrollspy();
  initCitationCards();
  mountWidgets();
  layoutSidenotes();

  let resizeTimer: number | undefined;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(layoutSidenotes, 120);
  });

  if (document.fonts?.ready) {
    document.fonts.ready.then(layoutSidenotes);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
