import { searchWeb } from './_searchHelper.js';

export const config = {
  runtime: 'edge',
};

function getSafeCorsHeaders(req) {
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');

  let allowOrigin = origin || '*';
  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (
        originUrl.host === host ||
        originUrl.hostname === 'localhost' ||
        originUrl.hostname === '127.0.0.1' ||
        originUrl.hostname.endsWith('.vercel.app')
      ) {
        allowOrigin = origin;
      }
    } catch {
      allowOrigin = 'null';
    }
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  };
}

export default async function handler(req) {
  const corsHeaders = getSafeCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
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
