/**
 * Lightweight, zero-dependency BibTeX parser for static scientific publishing.
 * Parses standard .bib files into structured citation entries.
 */

const LATEX_REPLACEMENTS = [
  [/\\"a/g, 'ä'], [/\\"o/g, 'ö'], [/\\"u/g, 'ü'], [/\\"A/g, 'Ä'], [/\\"O/g, 'Ö'], [/\\"U/g, 'Ü'],
  [/\\"e/g, 'ë'], [/\\"i/g, 'ï'], [/\\"\s*\{\\i\}/g, 'ï'],
  [/\\'a/g, 'á'], [/\\'e/g, 'é'], [/\\'i/g, 'í'], [/\\'o/g, 'ó'], [/\\'u/g, 'ú'], [/\\'c/g, 'ć'], [/\\'n/g, 'ń'],
  [/\\'A/g, 'Á'], [/\\'E/g, 'É'], [/\\'I/g, 'Í'], [/\\'O/g, 'Ó'], [/\\'U/g, 'Ú'],
  [/\\`a/g, 'à'], [/\\`e/g, 'è'], [/\\`i/g, 'ì'], [/\\`o/g, 'ò'], [/\\`u/g, 'ù'],
  [/\\\^a/g, 'â'], [/\\\^e/g, 'ê'], [/\\\^i/g, 'î'], [/\\\^o/g, 'ô'], [/\\\^u/g, 'û'],
  [/\\~n/g, 'ñ'], [/\\~a/g, 'ã'], [/\\~o/g, 'õ'],
  [/\\c\{c\}/g, 'ç'], [/\\c\{C\}/g, 'Ç'],
  [/\\v\{s\}/g, 'š'], [/\\v\{c\}/g, 'č'], [/\\v\{z\}/g, 'ž'],
  [/\\ss(?:\{\}|\b)/g, 'ß'], [/\\o(?:\{\}|\b)/g, 'ø'], [/\\O(?:\{\}|\b)/g, 'Ø'],
  [/\\l(?:\{\}|\b)/g, 'ł'], [/\\L(?:\{\}|\b)/g, 'Ł'],
  [/\\&/g, '&'], [/\\%/g, '%'], [/\\_/g, '_'], [/\\#/g, '#'],
  [/---/g, '—'], [/--/g, '–'], [/~/g, ' '],
];

function cleanLatex(str) {
  if (!str) return '';
  let out = str.replace(/\s+/g, ' ').trim();
  for (const [pattern, replacement] of LATEX_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  // Remove protective braces while preserving content
  out = out.replace(/[{}]/g, '');
  return out.trim();
}

function parseValue(src, startIdx) {
  let i = startIdx;
  while (i < src.length && /\s/.test(src[i])) i++;
  if (i >= src.length) return { value: '', nextIdx: i };

  let value = '';
  const ch = src[i];

  if (ch === '{') {
    let depth = 0;
    i++; // skip opening {
    const start = i;
    while (i < src.length) {
      if (src[i] === '{' && src[i - 1] !== '\\') depth++;
      else if (src[i] === '}' && src[i - 1] !== '\\') {
        if (depth === 0) break;
        depth--;
      }
      i++;
    }
    value = src.slice(start, i);
    i++; // skip closing }
  } else if (ch === '"') {
    let depth = 0;
    i++; // skip opening "
    const start = i;
    while (i < src.length) {
      if (src[i] === '{' && src[i - 1] !== '\\') depth++;
      else if (src[i] === '}' && src[i - 1] !== '\\') depth = Math.max(0, depth - 1);
      else if (src[i] === '"' && depth === 0 && src[i - 1] !== '\\') break;
      i++;
    }
    value = src.slice(start, i);
    i++; // skip closing "
  } else {
    const start = i;
    while (i < src.length && !/[,}\r\n]/.test(src[i])) i++;
    value = src.slice(start, i).trim();
  }

  // Handle BibTeX string concatenation with #
  while (i < src.length && /\s/.test(src[i])) i++;
  if (src[i] === '#') {
    const rest = parseValue(src, i + 1);
    return { value: value + rest.value, nextIdx: rest.nextIdx };
  }

  return { value, nextIdx: i };
}

/**
 * Parse BibTeX text into a map of lowercase key -> entry object.
 * @param {string} bibtex
 * @returns {Map<string, object>}
 */
export function parseBibtex(bibtex) {
  const entries = new Map();
  if (!bibtex) return entries;

  let i = 0;
  const len = bibtex.length;

  while (i < len) {
    const at = bibtex.indexOf('@', i);
    if (at === -1) break;
    i = at + 1;

    // Read entry type
    const typeStart = i;
    while (i < len && /[a-zA-Z]/.test(bibtex[i])) i++;
    const type = bibtex.slice(typeStart, i).toLowerCase();

    while (i < len && /\s/.test(bibtex[i])) i++;
    const openChar = bibtex[i];
    if (openChar !== '{' && openChar !== '(') continue;
    const closeChar = openChar === '{' ? '}' : ')';
    i++;

    // Skip @comment, @preamble, @string
    if (type === 'comment' || type === 'preamble' || type === 'string') {
      let depth = 1;
      while (i < len && depth > 0) {
        if (bibtex[i] === openChar) depth++;
        else if (bibtex[i] === closeChar) depth--;
        i++;
      }
      continue;
    }

    // Read citation key
    while (i < len && /\s/.test(bibtex[i])) i++;
    const keyStart = i;
    while (i < len && !/[,\s})]/.test(bibtex[i])) i++;
    const key = bibtex.slice(keyStart, i).trim();

    // Advance past comma
    while (i < len && bibtex[i] !== ',' && bibtex[i] !== closeChar) i++;
    if (bibtex[i] === ',') i++;

    const fields = {};
    while (i < len) {
      while (i < len && /[\s,]/.test(bibtex[i])) i++;
      if (i >= len || bibtex[i] === closeChar) {
        i++;
        break;
      }

      // Field name
      const fieldStart = i;
      while (i < len && /[a-zA-Z0-9_-]/.test(bibtex[i])) i++;
      const fieldName = bibtex.slice(fieldStart, i).toLowerCase();
      if (!fieldName) {
        i++;
        continue;
      }

      while (i < len && /\s/.test(bibtex[i])) i++;
      if (bibtex[i] !== '=') {
        while (i < len && bibtex[i] !== ',' && bibtex[i] !== closeChar) i++;
        continue;
      }
      i++; // skip '='

      const { value, nextIdx } = parseValue(bibtex, i);
      fields[fieldName] = cleanLatex(value);
      i = nextIdx;
    }

    if (key) {
      entries.set(key.toLowerCase(), normalizeEntry(key, type, fields));
    }
  }

  return entries;
}

function formatSingleAuthor(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return { full: '', last: '' };
  if (trimmed.includes(',')) {
    const [last, ...rest] = trimmed.split(',').map((s) => s.trim());
    const first = rest.join(' ');
    return {
      full: first ? `${first} ${last}` : last,
      last,
    };
  }
  const parts = trimmed.split(/\s+/);
  const last = parts[parts.length - 1];
  return { full: trimmed, last };
}

function normalizeEntry(key, type, fields) {
  const rawAuthors = fields.author
    ? fields.author.split(/\s+and\s+/i).map(formatSingleAuthor).filter((a) => a.full)
    : [];

  let authorShort = 'Unknown';
  if (rawAuthors.length === 1) {
    authorShort = rawAuthors[0].last;
  } else if (rawAuthors.length === 2) {
    authorShort = `${rawAuthors[0].last} & ${rawAuthors[1].last}`;
  } else if (rawAuthors.length > 2) {
    authorShort = `${rawAuthors[0].last} et al.`;
  }

  const authorList =
    rawAuthors.length <= 1
      ? rawAuthors[0]?.full || ''
      : rawAuthors.length === 2
        ? `${rawAuthors[0].full} and ${rawAuthors[1].full}`
        : `${rawAuthors.slice(0, -1).map((a) => a.full).join(', ')}, and ${rawAuthors[rawAuthors.length - 1].full}`;

  const venue =
    fields.journal ||
    fields.booktitle ||
    fields.publisher ||
    (fields.archiveprefix?.toLowerCase() === 'arxiv' || fields.eprint ? `arXiv:${fields.eprint || ''}` : '') ||
    fields.howpublished ||
    '';

  let url = fields.url || '';
  if (!url && fields.doi) {
    url = fields.doi.startsWith('http') ? fields.doi : `https://doi.org/${fields.doi}`;
  }
  if (!url && fields.eprint) {
    url = `https://arxiv.org/abs/${fields.eprint}`;
  }

  return {
    key,
    type,
    title: fields.title || key,
    authors: rawAuthors,
    authorList,
    authorShort,
    year: fields.year || '',
    venue,
    volume: fields.volume || '',
    pages: fields.pages || '',
    doi: fields.doi || '',
    eprint: fields.eprint || '',
    url,
    note: fields.note || '',
  };
}
