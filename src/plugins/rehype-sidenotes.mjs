import { visit } from 'unist-util-visit';

function cloneNode(node) {
  return JSON.parse(JSON.stringify(node));
}

function stripBackrefLinks(node) {
  if (!node || !Array.isArray(node.children)) return;
  node.children = node.children.filter((child) => {
    if (
      child.type === 'element' &&
      child.tagName === 'a' &&
      child.properties &&
      'dataFootnoteBackref' in child.properties
    ) {
      return false;
    }
    stripBackrefLinks(child);
    return true;
  });
}

function unwrapSingleParagraph(children) {
  const meaningful = children.filter(
    (c) => !(c.type === 'text' && /^\s*$/.test(c.value)),
  );
  if (meaningful.length === 1 && meaningful[0].type === 'element' && meaningful[0].tagName === 'p') {
    return meaningful[0].children;
  }
  return meaningful;
}

/**
 * Rehype plugin (runs AFTER rehype-katex):
 * Transforms standard Markdown GFM footnotes (`[^1]`) into Distill/Tufte-style
 * responsive sidenotes that float cleanly into the right margin on desktop
 * and expand as inline interactive notes on smaller screens.
 */
export function rehypeSidenotes() {
  return (tree) => {
    const footnoteMap = new Map(); // id (e.g. user-content-fn-1) -> { num, contentChildren }
    let footnoteSectionParent = null;
    let footnoteSectionIndex = -1;

    // 1. Collect rendered footnote definitions from GFM's <section data-footnotes>
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName === 'section' && node.properties && 'dataFootnotes' in node.properties) {
        footnoteSectionParent = parent;
        footnoteSectionIndex = index;

        let counter = 0;
        visit(node, 'element', (li) => {
          if (li.tagName === 'li' && li.properties?.id) {
            counter += 1;
            const cloned = cloneNode(li);
            stripBackrefLinks(cloned);
            footnoteMap.set(String(li.properties.id), {
              num: counter,
              children: unwrapSingleParagraph(cloned.children || []),
            });
          }
        });
      }
    });

    if (footnoteMap.size === 0) return;

    let refCounter = 0;

    // 2. Replace each <sup><a data-footnote-ref href="#id">N</a></sup> with a sidenote wrapper
    visit(tree, 'element', (node, index, parent) => {
      if (!parent || index === undefined) return;
      if (node.tagName !== 'sup') return;

      const anchor = node.children?.find(
        (c) => c.type === 'element' && c.tagName === 'a' && c.properties && 'dataFootnoteRef' in c.properties,
      );
      if (!anchor) return;

      const href = String(anchor.properties.href || '');
      const targetId = href.startsWith('#') ? href.slice(1) : href;
      const fn = footnoteMap.get(targetId);
      if (!fn) return;

      refCounter += 1;
      const checkboxId = `sn-toggle-${refCounter}`;

      // Pure CSS + accessible sidenote markup (no layout shift, works even without JS,
      // and enhanced by our small sidenote collision-avoidance script)
      const wrapper = {
        type: 'element',
        tagName: 'span',
        properties: { className: ['sidenote-wrapper'] },
        children: [
          {
            type: 'element',
            tagName: 'label',
            properties: {
              htmlFor: checkboxId,
              className: ['sidenote-number'],
              title: 'Toggle footnote',
            },
            children: [{ type: 'text', value: String(fn.num) }],
          },
          {
            type: 'element',
            tagName: 'input',
            properties: {
              type: 'checkbox',
              id: checkboxId,
              className: ['sidenote-toggle'],
              ariaLabel: `Toggle footnote ${fn.num}`,
            },
            children: [],
          },
          {
            type: 'element',
            tagName: 'span',
            properties: {
              className: ['sidenote'],
              role: 'note',
              'data-sidenote-num': String(fn.num),
            },
            children: [
              {
                type: 'element',
                tagName: 'span',
                properties: { className: ['sidenote-index'] },
                children: [{ type: 'text', value: `${fn.num}. ` }],
              },
              ...cloneNode(fn.children),
            ],
          },
        ],
      };

      parent.children.splice(index, 1, wrapper);
    });

    // 3. Remove the bottom GFM footnotes section since notes now live in the margin/inline
    if (footnoteSectionParent && footnoteSectionIndex >= 0) {
      footnoteSectionParent.children.splice(footnoteSectionIndex, 1);
    }
  };
}
