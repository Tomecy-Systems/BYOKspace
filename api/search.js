import { searchWeb } from './_searchHelper.js';
import { getSafeCorsHeaders } from './_security.js';
import { rateLimit, rateLimitHeaders } from './_rateLimit.js';

export const config = {
  runtime: 'edge',
};

// Each search fans out to outbound requests (DuckDuckGo + Wikipedia fallback),
// so an unlimited endpoint is a free scraping proxy and risks the deployment
// IP getting blocked upstream. The window is generous for real interactive use
// but caps automated abuse. Fail-open like the other limiters.
const RL_BUCKET = 'search';
const RL_LIMIT = 30;
const RL_WINDOW = 60;

export default async function handler(req) {
  const corsHeaders = getSafeCorsHeaders(req, 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  // Fail-open rate limit. A limiter hiccup must never bounce a legitimate
  // search, so any limiter error allows the request through.
  const rl = await rateLimit(req, { bucket: RL_BUCKET, limit: RL_LIMIT, windowSec: RL_WINDOW });
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({ error: 'Rate limit exceeded. Please slow down and retry shortly.', results: [] }),
      {
        status: 429,
        headers: {
          ...corsHeaders,
          ...rateLimitHeaders(rl, RL_LIMIT),
          'Content-Type': 'application/json',
        },
      }
    );
  }

  try {
    let query = '';
    let limit = 6;

    if (req.method === 'GET') {
      const url = new URL(req.url);
      query = url.searchParams.get('q') || '';
      limit = parseInt(url.searchParams.get('limit') || '6', 10);
    } else {
      const body = await req.json().catch(() => ({}));
      query = body.q || body.query || '';
      limit = parseInt(body.limit || '6', 10);
    }

    query = typeof query === 'string' ? query.trim().slice(0, 300) : '';
    limit = Math.min(Math.max(isNaN(limit) ? 6 : limit, 1), 10);

    if (!query) {
      return new Response(JSON.stringify({ query: '', results: [] }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const results = await searchWeb(query, limit);
    return new Response(JSON.stringify({ query: query.trim(), results }), {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || 'Web search failed', results: [] }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
}
