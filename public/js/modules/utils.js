export function sanitizeHTML(html) {
  if (window.DOMPurify) {
    return window.DOMPurify.sanitize(html);
  }
  const div = document.createElement('div');
  div.textContent = html;
  return div.innerHTML;
}

export function sanitizeFileName(name) {
  if (!name) return null;
  // Block directory traversal and path separators
  const clean = name.replace(/[\/\\]/g, '').replace(/\0/g, '').replace(/\.\.+/g, '').trim();
  return clean.length > 0 ? clean : null;
}
