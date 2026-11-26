/**
 * Client-side helper for model-agnostic, zero-key Live Web Search via /api/search.
 */
import { t as i18nT } from '../i18n/index.js';

export function extractSearchQuery(userText = '') {
  const withoutCodeBlocks = String(userText)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (withoutCodeBlocks.length <= 220) {
    return withoutCodeBlocks;
  }

  const sliced = withoutCodeBlocks.slice(0, 220);
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim();
}

export async function performWebSearch(query, { maxResults = 5, signal } = {}) {
  const cleanQuery = extractSearchQuery(query);
  if (!cleanQuery) return { query: '', results: [] };

  const url = `/api/search?q=${encodeURIComponent(cleanQuery)}&limit=${maxResults}`;
  const res = await fetch(url, {
    method: 'GET',
    signal
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(i18nT('services.webSearch.failed', { status: res.status, error: errText || res.statusText }));
  }

  const data = await res.json();
  return {
    query: data?.query || cleanQuery,
    results: Array.isArray(data?.results) ? data.results : []
  };
}

export function buildWebSearchContextPrompt(query, results = []) {
  if (!Array.isArray(results) || results.length === 0) return '';

  const formattedSources = results
    .map((item, idx) => {
      const title = item.title || item.domain || i18nT('services.webSearch.fallbackSourceTitle');
      const url = item.url || '';
      const snippet = item.snippet ? i18nT('services.webSearch.snippetLine', { snippet: item.snippet }) : '';
      return `[${idx + 1}] ${title}\n   URL: ${url}${snippet}`;
    })
    .join('\n\n');

  const today = new Date().toISOString().split('T')[0];

  return [
    i18nT('services.webSearch.contextHeader', { date: today, query }),
    formattedSources,
    '',
    i18nT('services.webSearch.sourceInstruction')
  ].join('\n');
}
