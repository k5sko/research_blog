import { visit } from 'unist-util-visit';

const MATH_ENVIRONMENTS = {
  theorem: 'Theorem',
  lemma: 'Lemma',
  proposition: 'Proposition',
  corollary: 'Corollary',
  definition: 'Definition',
  assumption: 'Assumption',
  conjecture: 'Conjecture',
  remark: 'Remark',
  example: 'Example',
  proof: 'Proof',
};

const CALLOUT_TYPES = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
  callout: 'Note',
};

const WIDTH_CLASS_MAP = {
  body: 'l-body',
  outset: 'l-body-outset',
  page: 'l-page',
  screen: 'l-screen',
  gutter: 'l-gutter',
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractDirectiveLabel(node) {
  if (!node.children || node.children.length === 0) return '';
  const first = node.children[0];
  if (first.type === 'paragraph' && first.data?.directiveLabel) {
    node.children.shift();
    return first.children
      .map((c) => c.value || '')
      .join('')
      .trim();
  }
  return '';
}

/**
 * Remark plugin transforming pure Markdown directives and GitHub-style alerts into
 * Distill-style figures, theorem/proof environments, callouts, margin notes, and interactive widgets.
 *
 * Supported syntax:
 *  - :::theorem[Title] ... :::   (also lemma, proposition, definition, proof, remark, etc.)
 *  - :::note[Title] ... :::      (also tip, important, warning, caution, callout)
 *  - > [!NOTE] ...               (GitHub-style blockquote alerts)
 *  - :::figure{width="page" caption="..."} ... :::
 *  - :::margin ... :::
 *  - :::widget{name="edge-of-stability" width="page" caption="..."} :::
 */
export function remarkScientificDirectives() {
  return (tree) => {
    // 0. Restore single-colon textDirectives (e.g. `:foo` in `\eqref{eq:foo}` or `foo:bar`)
    //    back into literal text and merge adjacent text nodes so prose colons never break.
    visit(tree, (node) => {
      if (!Array.isArray(node.children)) return;
      let changed = false;
      const nextChildren = [];
      for (const child of node.children) {
        if (child.type === 'textDirective') {
          changed = true;
          let raw = `:${child.name}`;
          if (child.children && child.children.length > 0) {
            const inner = child.children.map((c) => c.value || '').join('');
            raw += `[${inner}]`;
          }
          if (nextChildren.length > 0 && nextChildren[nextChildren.length - 1].type === 'text') {
            nextChildren[nextChildren.length - 1].value += raw;
          } else {
            nextChildren.push({ type: 'text', value: raw });
          }
        } else if (
          child.type === 'text' &&
          nextChildren.length > 0 &&
          nextChildren[nextChildren.length - 1].type === 'text'
        ) {
          changed = true;
          nextChildren[nextChildren.length - 1].value += child.value;
        } else {
          nextChildren.push(child);
        }
      }
      if (changed) {
        node.children = nextChildren;
      }
    });

    const counters = {
      theorem: 0,
      lemma: 0,
      proposition: 0,
      corollary: 0,
      definition: 0,
      assumption: 0,
      conjecture: 0,
      remark: 0,
      example: 0,
      figure: 0,
    };

    // 1. Handle GitHub-style blockquote callouts: > [!NOTE], > [!WARNING], etc.
    visit(tree, 'blockquote', (node) => {
      const first = node.children?.[0];
      if (!first || first.type !== 'paragraph') return;
      const firstText = first.children?.[0];
      if (!firstText || firstText.type !== 'text') return;

      const match = firstText.value.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*\n?/i);
      if (!match) return;

      const kind = match[1].toLowerCase();
      firstText.value = firstText.value.slice(match[0].length);
      if (!firstText.value && first.children.length === 1) {
        node.children.shift();
      }

      node.data = {
        hName: 'aside',
        hProperties: {
          className: ['callout', `callout-${kind}`],
        },
      };

      node.children.unshift({
        type: 'html',
        value: `<div class="callout-title">${CALLOUT_TYPES[kind]}</div>`,
      });
    });

    // 2. Handle container & leaf directives
    visit(tree, (node) => {
      if (node.type !== 'containerDirective' && node.type !== 'leafDirective') return;

      const name = (node.name || '').toLowerCase();
      const attrs = node.attributes || {};
      const labelTitle = extractDirectiveLabel(node) || attrs.title || '';

      // Math environments (theorem, lemma, definition, proof, etc.)
      if (name in MATH_ENVIRONMENTS) {
        const displayLabel = MATH_ENVIRONMENTS[name];
        const isProof = name === 'proof';
        let heading = displayLabel;

        if (!isProof) {
          counters[name] = (counters[name] || 0) + 1;
          heading = `${displayLabel} ${counters[name]}`;
        }
        if (labelTitle) {
          heading += ` (${escapeHtml(labelTitle)})`;
        }

        const id = attrs.id ? String(attrs.id) : undefined;
        node.data = {
          hName: 'div',
          hProperties: {
            ...(id ? { id } : {}),
            className: ['math-env', `math-env-${name}`],
          },
        };

        node.children.unshift({
          type: 'html',
          value: `<div class="math-env-header">${heading}${isProof ? '.' : ''}</div>`,
        });

        if (isProof) {
          node.children.push({
            type: 'html',
            value: `<span class="qed-symbol" aria-label="Q.E.D.">∎</span>`,
          });
        }
        return;
      }

      // Callout boxes
      if (name in CALLOUT_TYPES) {
        const title = labelTitle || CALLOUT_TYPES[name];
        node.data = {
          hName: 'aside',
          hProperties: {
            className: ['callout', `callout-${name}`],
          },
        };
        node.children.unshift({
          type: 'html',
          value: `<div class="callout-title">${escapeHtml(title)}</div>`,
        });
        return;
      }

      // Margin note / aside (unnumbered)
      if (name === 'margin') {
        node.data = {
          hName: 'aside',
          hProperties: {
            className: ['margin-note'],
            role: 'note',
          },
        };
        return;
      }

      // Distill-grid wide/bleed figures
      if (name === 'figure') {
        counters.figure += 1;
        const figNum = counters.figure;
        const widthClass = WIDTH_CLASS_MAP[attrs.width] || 'l-body-outset';
        const caption = attrs.caption || labelTitle;
        const id = attrs.id || `fig-${figNum}`;

        node.data = {
          hName: 'figure',
          hProperties: {
            id,
            className: ['distill-figure', widthClass],
          },
        };

        if (caption) {
          node.children.push({
            type: 'html',
            value: `<figcaption><span class="fig-label">Figure ${figNum}.</span> ${escapeHtml(caption)}</figcaption>`,
          });
        }
        return;
      }

      // Interactive Widgets embedded from pure Markdown
      if (name === 'widget') {
        const widgetName = attrs.name || labelTitle;
        if (!widgetName) return;
        counters.figure += 1;
        const figNum = counters.figure;
        const widthClass = WIDTH_CLASS_MAP[attrs.width] || 'l-page';
        const caption = attrs.caption || '';
        const id = attrs.id || `widget-${widgetName}-${figNum}`;

        // Pass all extra attributes as widget props
        const props = {};
        for (const [k, v] of Object.entries(attrs)) {
          if (!['name', 'width', 'caption', 'id', 'class'].includes(k)) {
            props[k] = v;
          }
        }

        node.data = {
          hName: 'figure',
          hProperties: {
            id,
            className: ['distill-figure', 'distill-widget-figure', widthClass],
            'data-widget': widgetName,
            'data-props': JSON.stringify(props),
          },
        };

        const children = [
          {
            type: 'html',
            value: `<div class="widget-mount"><div class="widget-loading">Loading interactive visualization…</div></div>`,
          },
        ];

        if (caption) {
          children.push({
            type: 'html',
            value: `<figcaption><span class="fig-label">Figure ${figNum}.</span> ${escapeHtml(caption)}</figcaption>`,
          });
        }

        node.children = children;
      }
    });
  };
}
