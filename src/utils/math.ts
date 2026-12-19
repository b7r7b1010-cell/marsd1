import katex from 'katex';
import DOMPurify from 'dompurify';

/**
 * Safely renders mixed Arabic prose + inline ($...$) / block ($$...$$) LaTeX
 * using katex.renderToString() + DOMPurify to prevent XSS while preserving < and >.
 */
export function renderMathHtml(raw: string): string {
  if (!raw) return '';

  const escapeHtml = (text: string) =>
    text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');

  const parts: string[] = [];
  const regex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      parts.push(escapeHtml(raw.slice(lastIndex, match.index)));
    }
    const token = match[0];
    const isDisplay = token.startsWith('$$') && token.endsWith('$$');
    const latex = isDisplay ? token.slice(2, -2).trim() : token.slice(1, -1).trim();
    try {
      const rendered = katex.renderToString(latex, {
        displayMode: isDisplay,
        throwOnError: false,
        strict: false,
        trust: false,
        output: 'html',
      });
      parts.push(
        isDisplay
          ? `<div class="math-ltr my-2 block text-center overflow-x-auto">${rendered}</div>`
          : `<span class="math-ltr mx-0.5">${rendered}</span>`
      );
    } catch {
      parts.push(`<span class="math-ltr font-mono text-sm">${escapeHtml(latex)}</span>`);
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < raw.length) {
    parts.push(escapeHtml(raw.slice(lastIndex)));
  }

  const combined = parts.join('');
  return DOMPurify.sanitize(combined, {
    USE_PROFILES: { html: true, mathMl: true, svg: true },
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
  });
}

export function sanitizeUrl(url: string | undefined | null): string {
  if (!url) return '#';
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return '#';
  } catch {
    return '#';
  }
}

export function sanitizePlainText(input: string): string {
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }).trim();
}
