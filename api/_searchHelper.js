/**
 * Zero-Key DuckDuckGo Web Search Helper (Node & Edge Runtime compatible)
 * Parses DuckDuckGo HTML results without external dependencies, with Wikipedia fallback.
 */

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

// Highest valid Unicode code point. Anything above this makes
// String.fromCodePoint throw a RangeError, so we must reject it.
const MAX_CODE_POINT = 0x10ffff;

/**
 * Safely converts a numeric character reference to its string form.
 * Out-of-range or malformed values collapse to an empty string instead of
 * throwing, so a manipulated upstream response cannot crash the parser.
 */
function safeFromCodePoint(code) {
  if (!Number.isFinite(code) || code < 0 || code > MAX_CODE_POINT) return '';
  // Surrogate range is not a valid standalone code point.
  if (code >= 0xd800 && code <= 0xdfff) return '';
  try {
    return String.fromCodePoint(code);
  } catch {
    return '';
  }
}

export function decodeHtmlEntities(str = '') {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, dec) => safeFromCodePoint(parseInt(dec, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => safeFromCodePoint(parseInt(hex, 16)));
}

function cleanText(html = '') {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTargetUrl(rawHref = '') {
  if (!rawHref) return null;
  let href = decodeHtmlEntities(rawHref.trim());
  if (href.startsWith('//')) {
    href = 'https:' + href;
  }

  try {
    const parsed = new URL(href, 'https://duckduckgo.com');
    // Skip DuckDuckGo ad redirects
    if (parsed.hostname.includes('duckduckgo.com') && parsed.pathname.includes('y.js')) {
      return null;
    }
    const uddg = parsed.searchParams.get('uddg');
    const target = uddg ? decodeURIComponent(uddg) : parsed.toString();
    const finalUrl = new URL(target);
    if (finalUrl.protocol !== 'http:' && finalUrl.protocol !== 'https:') {
      return null;
    }
    if (finalUrl.hostname.includes('duckduckgo.com') && finalUrl.pathname.includes('y.js')) {
      return null;
    }
    return finalUrl.toString();
  } catch {
    return null;
  }
}

export function parseDuckDuckGoHtml(html = '', maxResults = 6) {
  if (!html) return [];

  const results = [];
  const seenUrls = new Set();

  // Split by result containers so each block keeps its matching title, url, and snippet
  const blocks = html.split(/<div[^>]*class="[^"]*\bresult\b[^"]*"[^>]*>/i).slice(1);

  for (const block of blocks) {
    if (results.length >= maxResults) break;

    // Skip sponsored ads
    if (/\bresult--ad\b|\bbadge--ad\b/i.test(block.slice(0, 300))) {
      continue;
    }

    const titleMatch = block.match(/<a[^>]*class="[^"]*\bresult__a\b[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!titleMatch) continue;

    const url = extractTargetUrl(titleMatch[1]);
    const title = cleanText(titleMatch[2]);
    if (!url || !title) continue;

    if (seenUrls.has(url)) continue;
    seenUrls.add(url);

    const snippetMatch = block.match(
      /<(?:a|div|span)[^>]*class="[^"]*\bresult__snippet\b[^"]*"[^>]*>([\s\S]*?)<\/(?:a|div|span)>/i
    );
    const snippet = snippetMatch ? cleanText(snippetMatch[1]) : '';

    let domain = '';
    try {
      domain = new URL(url).hostname.replace(/^www\./, '');
    } catch {
      domain = '';
    }

    results.push({
      title,
      url,
      snippet,
      domain
    });
  }

  return results;
}

async function searchWikipediaFallback(query, maxResults = 4, signal) {
  const results = [];
  for (const lang of ['de', 'en']) {
    if (results.length >= maxResults) break;
    try {
      const apiUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        query
      )}&utf8=&format=json&srlimit=${maxResults}`;
      const res = await fetch(apiUrl, {
        headers: { 'User-Agent': USER_AGENT },
        signal
      });
      if (!res.ok) continue;
      const data = await res.json();
      const hits = data?.query?.search || [];
      for (const hit of hits) {
        if (results.length >= maxResults) break;
        const pageUrl = `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(
          (hit.title || '').replace(/ /g, '_')
        )}`;
        if (results.some(r => r.url === pageUrl)) continue;
        results.push({
          title: `${hit.title} – Wikipedia`,
          url: pageUrl,
          snippet: cleanText(hit.snippet || ''),
          domain: `${lang}.wikipedia.org`
        });
      }
    } catch {
      // Ignore fallback error
    }
  }
  return results;
}

export async function searchWeb(query, maxResults = 6) {
  const cleanQuery = (query || '').trim();
  if (!cleanQuery) return [];

  const limit = Math.min(Math.max(parseInt(maxResults, 10) || 6, 1), 10);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 9000);

  try {
    const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(cleanQuery)}`;
    const res = await fetch(ddgUrl, {
      method: 'GET',
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'
      },
      signal: controller.signal
    });

    if (res.ok) {
      const html = await res.text();
      const parsed = parseDuckDuckGoHtml(html, limit);
      if (parsed.length > 0) {
        return parsed;
      }
    }

    // Fallback to Wikipedia API if DuckDuckGo returned no results or blocked
    return await searchWikipediaFallback(cleanQuery, Math.min(limit, 4), controller.signal);
  } finally {
    clearTimeout(timeoutId);
  }
}
