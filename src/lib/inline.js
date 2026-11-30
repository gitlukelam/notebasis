// The extractor carries markdown-ish text: bold, emphasis, code, links.
// Render exactly that whitelist and nothing else. Everything is escaped first,
// so a note can never inject markup.
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ESCAPES[c]);
}

export function inline(text) {
  if (!text) return '';
  let s = escapeHtml(text).replace(/\s*\n+\s*/g, ' ').trim();

  // [label](url) — links only to http(s), so no javascript: or data: URLs.
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noopener nofollow">$1</a>');
  // `code`
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  // **bold** then *emphasis*
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[\s(])\*([^*]+)\*(?=[\s.,;:)]|$)/g, '$1<em>$2</em>');

  return s;
}
