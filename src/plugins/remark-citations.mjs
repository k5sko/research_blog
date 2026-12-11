import fs from 'node:fs';
import path from 'node:path';
import { visit } from 'unist-util-visit';
import { parseBibtex } from './bibtex-parser.mjs';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadBibliography(vfile) {
  const filePath = vfile.path || vfile.history?.[0] || '';
  const postDir = filePath ? path.dirname(filePath) : process.cwd();
  const frontmatter = vfile.data?.astro?.frontmatter || {};
  const candidates = [];

  if (frontmatter.bibliography) {
    candidates.push(path.resolve(postDir, frontmatter.bibliography));
    candidates.push(path.resolve(process.cwd(), frontmatter.bibliography));
  }
  candidates.push(path.join(postDir, 'references.bib'));
  candidates.push(path.resolve(process.cwd(), 'src/data/references.bib'));

  const merged = new Map();
  // Load global fallback first so post-specific entries override global ones
  const uniquePaths = [...new Set(candidates)].reverse();
  for (const candidate of uniquePaths) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const text = fs.readFileSync(candidate, 'utf-8');
      const parsed = parseBibtex(text);
      for (const [k, v] of parsed.entries()) {
        merged.set(k, v);
      }
    }
  }
  return merged;
}

function renderHoverCard(citedItems) {
  const itemsHtml = citedItems
    .map(({ num, entry, locator }) => {
      const title = escapeHtml(entry.title);
      const authors = escapeHtml(entry.authorList || entry.authorShort);
      const metaParts = [entry.venue, entry.year].filter(Boolean).map(escapeHtml);
      const locatorHtml = locator ? `<span class="cite-card-locator">${escapeHtml(locator)}</span>` : '';
      const linkHtml = entry.url
        ? `<a class="cite-card-link" href="${escapeHtml(entry.url)}" target="_blank" rel="noopener noreferrer">Open paper ↗</a>`
        : '';
      return `<span class="cite-card-item">
        <span class="cite-card-title"><span class="cite-card-num">[${num}]</span> ${title}</span>
        ${authors ? `<span class="cite-card-authors">${authors}</span>` : ''}
        ${metaParts.length || locatorHtml ? `<span class="cite-card-meta">${metaParts.join(' · ')} ${locatorHtml}</span>` : ''}
        ${linkHtml}
      </span>`;
    })
    .join('');

  return `<span class="cite-hover-card" role="tooltip">${itemsHtml}</span>`;
}

function renderReferenceList(citedOrder) {
  const items = citedOrder
    .map(({ num, entry }) => {
      const title = escapeHtml(entry.title);
      const authors = escapeHtml(entry.authorList);
      const titleNode = entry.url
        ? `<a href="${escapeHtml(entry.url)}" target="_blank" rel="noopener noreferrer">${title}</a>`
        : title;
      const meta = [entry.venue ? `<em>${escapeHtml(entry.venue)}</em>` : '', escapeHtml(entry.year)]
        .filter(Boolean)
        .join(', ');
      const badges = [];
      if (entry.eprint) {
        badges.push(
          `<a class="ref-badge" href="https://arxiv.org/abs/${escapeHtml(entry.eprint)}" target="_blank" rel="noopener noreferrer">arXiv</a>`,
        );
      }
      if (entry.doi) {
        const doiUrl = entry.doi.startsWith('http') ? entry.doi : `https://doi.org/${entry.doi}`;
        badges.push(
          `<a class="ref-badge" href="${escapeHtml(doiUrl)}" target="_blank" rel="noopener noreferrer">DOI</a>`,
        );
      }
      if (!entry.eprint && !entry.doi && entry.url) {
        badges.push(
          `<a class="ref-badge" href="${escapeHtml(entry.url)}" target="_blank" rel="noopener noreferrer">Link</a>`,
        );
      }

      return `<li id="ref-${escapeHtml(entry.key.toLowerCase())}" class="distill-ref-item" value="${num}">
        <span class="ref-title">${titleNode}</span>
        <div class="ref-meta">${authors ? `${authors}. ` : ''}${meta}${meta ? '.' : ''} ${badges.join(' ')}</div>
      </li>`;
    })
    .join('\n');

  return `<section id="references" class="distill-references l-body">
  <h2>References</h2>
  <ol class="distill-ref-list">
    ${items}
  </ol>
</section>`;
}

/**
 * Remark plugin: parses Pandoc-style citations [@key] and [@key1; @key2, p. 4]
 * in pure Markdown, renders inline numbered citations with Distill hover cards,
 * and appends a formatted References section at the end of the article.
 */
export function remarkCitations() {
  // Matches [@key] or [@key1; @key2, locator] — avoids matching markdown links [@x](url)
  const CITE_REGEX = /\[(@[a-zA-Z0-9_.:/-]+(?:[^[\]]*))\]/g;

  return (tree, vfile) => {
    const bib = loadBibliography(vfile);
    if (bib.size === 0) return;

    const citedMap = new Map(); // lowerKey -> { num, entry }
    const citedOrder = [];

    function getCitation(rawKey) {
      const lower = rawKey.toLowerCase();
      if (citedMap.has(lower)) return citedMap.get(lower);
      const entry = bib.get(lower);
      if (!entry) return null;
      const item = { num: citedOrder.length + 1, entry };
      citedMap.set(lower, item);
      citedOrder.push(item);
      return item;
    }

    visit(tree, 'text', (node, index, parent) => {
      if (!parent || index === undefined) return;
      if (parent.type === 'code' || parent.type === 'inlineCode' || parent.type === 'link') return;
      if (!node.value || !node.value.includes('[@')) return;

      const text = node.value;
      CITE_REGEX.lastIndex = 0;
      let match;
      let lastIdx = 0;
      const newNodes = [];

      while ((match = CITE_REGEX.exec(text)) !== null) {
        const inner = match[1];
        const parts = inner
          .split(';')
          .map((p) => p.trim())
          .filter(Boolean);

        const resolved = [];
        let allMatched = parts.length > 0;

        for (const part of parts) {
          const m = part.match(/^@([a-zA-Z0-9_.:/-]+)(?:,\s*(.+))?$/);
          if (!m) {
            allMatched = false;
            break;
          }
          const found = getCitation(m[1]);
          if (!found) {
            allMatched = false;
            break;
          }
          resolved.push({ ...found, locator: m[2]?.trim() || '' });
        }

        if (!allMatched) continue;

        if (match.index > lastIdx) {
          newNodes.push({ type: 'text', value: text.slice(lastIdx, match.index) });
        }

        const linksHtml = resolved
          .map(
            ({ num, entry }) =>
              `<a href="#ref-${escapeHtml(entry.key.toLowerCase())}" class="cite-link">${num}</a>`,
          )
          .join(', ');

        const html = `<span class="distill-cite" tabindex="0"><span class="cite-brackets">[${linksHtml}]</span>${renderHoverCard(resolved)}</span>`;
        newNodes.push({ type: 'html', value: html });
        lastIdx = match.index + match[0].length;
      }

      if (newNodes.length > 0) {
        if (lastIdx < text.length) {
          newNodes.push({ type: 'text', value: text.slice(lastIdx) });
        }
        parent.children.splice(index, 1, ...newNodes);
        return index + newNodes.length;
      }
    });

    if (citedOrder.length > 0) {
      tree.children.push({
        type: 'html',
        value: renderReferenceList(citedOrder),
      });
    }
  };
}
