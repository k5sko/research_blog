import { visit } from 'unist-util-visit';

/**
 * Remark plugin for numbered equations and \eqref{...} / (@eq:...) cross-references.
 *
 * Usage in pure Markdown:
 *   $$
 *   \theta_{t+1} = \theta_t - \eta \nabla \mathcal{L}(\theta_t)
 *   \label{eq:gd}
 *   $$
 *
 * Reference in prose:
 *   As shown in Eq. \eqref{eq:gd} or Eq. (@eq:gd), ...
 */
export function remarkEquations() {
  const LABEL_RE = /\\label\{([^}]+)\}/;
  const TAG_RE = /\\tag\{([^}]+)\}/;
  const REF_RE = /\\eqref\{([^}]+)\}|\(@(eq:[a-zA-Z0-9_-]+)\)/g;

  return (tree) => {
    const labelToNum = new Map();
    let eqCounter = 0;

    // Pass 1: find display math blocks with \label{...}, assign numbers, and wrap with anchor div
    visit(tree, 'math', (node, index, parent) => {
      if (!node.value || !parent || index === undefined) return;
      if (parent.type === 'equationBlock') return;

      const labelMatch = node.value.match(LABEL_RE);
      const tagMatch = node.value.match(TAG_RE);

      if (labelMatch) {
        const label = labelMatch[1].trim();
        let num;
        if (tagMatch) {
          num = tagMatch[1].trim();
          node.value = node.value.replace(LABEL_RE, '').trim();
        } else {
          eqCounter += 1;
          num = String(eqCounter);
          node.value = `${node.value.replace(LABEL_RE, '').trim()}\n\\tag{${num}}`;
        }

        const normalized = label.replace(/^eq[:-]/i, '').replace(/[^a-zA-Z0-9_-]/g, '-');
        const anchorId = `eq-${normalized}`;
        labelToNum.set(label, { num, id: anchorId });

        const wrapper = {
          type: 'equationBlock',
          data: {
            hName: 'div',
            hProperties: {
              id: anchorId,
              className: ['equation-block'],
            },
          },
          children: [node],
        };

        parent.children.splice(index, 1, wrapper);
        return index + 1;
      }
    });

    if (labelToNum.size === 0) return;

    // Pass 2: resolve \eqref{label} and (@eq:label) in text nodes
    visit(tree, 'text', (node, index, parent) => {
      if (!parent || index === undefined) return;
      if (parent.type === 'code' || parent.type === 'inlineCode') return;
      if (!node.value || (!node.value.includes('\\eqref{') && !node.value.includes('(@eq:'))) return;

      const text = node.value;
      REF_RE.lastIndex = 0;
      let match;
      let lastIdx = 0;
      const out = [];

      while ((match = REF_RE.exec(text)) !== null) {
        const key = (match[1] || match[2]).trim();
        const found = labelToNum.get(key);
        if (!found) continue;

        if (match.index > lastIdx) {
          out.push({ type: 'text', value: text.slice(lastIdx, match.index) });
        }
        out.push({
          type: 'html',
          value: `<a href="#${found.id}" class="eq-ref">(${found.num})</a>`,
        });
        lastIdx = match.index + match[0].length;
      }

      if (out.length > 0) {
        if (lastIdx < text.length) {
          out.push({ type: 'text', value: text.slice(lastIdx) });
        }
        parent.children.splice(index, 1, ...out);
        return index + out.length;
      }
    });
  };
}
