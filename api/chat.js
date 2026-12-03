import { isAllowedChatEndpoint, getSafeCorsHeaders } from './_security.js';
import { rateLimit, rateLimitHeaders } from './_rateLimit.js';

export const config = {
  runtime: 'edge',
};

const DEFAULT_ENDPOINT = 'https://api.kie.ai/openai/v1/chat/completions';
const MAX_SIZE = 10 * 1024 * 1024; // 10MB limit for image payloads
// Connect/header timeout only: cleared once fetch() resolves so long SSE streams are not aborted.
const UPSTREAM_HEADER_TIMEOUT_MS = 25_000;

// Relay calls are expensive (they forward to paid upstream providers), so the
// window is generous enough for real chat usage but caps automated abuse.
const RL_BUCKET = 'chat';
const RL_LIMIT = 60;
const RL_WINDOW = 60;

export default async function handler(req) {
  // Chat needs to forward auth and provider-routing headers from the browser.
  const corsHeaders = getSafeCorsHeaders(
    req,
    'GET, POST, OPTIONS',
    'Authorization, x-api-endpoint, x-api-key, anthropic-version'
  );

  // Preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  if (req.method !== 'POST' && req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  // Fail-open rate limit. A limiter hiccup must never bounce legitimate chat.
  const rl = await rateLimit(req, { bucket: RL_BUCKET, limit: RL_LIMIT, windowSec: RL_WINDOW });
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({ error: 'Rate limit exceeded. Please slow down and retry shortly.' }),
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
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Missing or invalid Authorization header.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const rawEndpoint = req.headers.get('x-api-endpoint');
    const customEndpoint =
      rawEndpoint && rawEndpoint.trim() && rawEndpoint !== 'undefined' && rawEndpoint !== 'null'
        ? rawEndpoint.trim()
        : DEFAULT_ENDPOINT;

    // SSRF validation: HTTPS + not a private host + on the provider allowlist.
    // The allowlist is the primary defense against DNS-rebinding style SSRF,
    // where an attacker-controlled domain resolves to an internal IP.
    if (!isAllowedChatEndpoint(customEndpoint)) {
      return new Response(
        JSON.stringify({
          error: `Forbidden endpoint (${customEndpoint}). Only HTTPS endpoints on the approved provider allowlist are permitted. Set ALLOWED_CHAT_HOSTS to extend it.`,
        }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const outboundHeaders = {
      Authorization: authHeader,
    };

    if (
      customEndpoint.includes('anthropic.com') ||
      customEndpoint.includes('mwapi.dev') ||
      customEndpoint.endsWith('/v1/messages')
    ) {
      const token = authHeader.replace(/^Bearer\s+/i, '');
      outboundHeaders['x-api-key'] = req.headers.get('x-api-key') || token;
      outboundHeaders['anthropic-version'] = req.headers.get('anthropic-version') || '2023-06-01';
    }

    let upstreamBody = undefined;

    if (req.method === 'POST') {
      const contentType = req.headers.get('content-type') || 'application/json';
      const isMultipart = contentType.includes('multipart/form-data');

      // Reject oversized payloads from the declared Content-Length BEFORE
      // buffering the whole body into memory. This is a memory-DoS guard:
      // the earlier code only checked size after fully reading the request.
      const declaredLength = parseInt(req.headers.get('content-length') || '', 10);
      if (Number.isFinite(declaredLength) && declaredLength > MAX_SIZE) {
        return new Response(JSON.stringify({ error: 'Payload too large (max 10MB)' }), {
          status: 413,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (isMultipart) {
        outboundHeaders['Content-Type'] = contentType;
        upstreamBody = await req.arrayBuffer();
        if (upstreamBody.byteLength > MAX_SIZE) {
          return new Response(JSON.stringify({ error: 'Payload too large (max 10MB)' }), {
            status: 413,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      } else {
        outboundHeaders['Content-Type'] = 'application/json';
        const bodyText = await req.text();
        if (bodyText.length > MAX_SIZE) {
          return new Response(JSON.stringify({ error: 'Payload too large (max 10MB)' }), {
            status: 413,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        try {
          JSON.parse(bodyText);
        } catch {
          return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
        upstreamBody = bodyText;
      }
    }

    // Server-side call to the upstream provider with a connect/header timeout.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_HEADER_TIMEOUT_MS);
    let upstreamResponse;
    try {
      upstreamResponse = await fetch(customEndpoint, {
        method: req.method,
        headers: outboundHeaders,
        body: upstreamBody,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const respContentType = upstreamResponse.headers.get('content-type') || 'application/json';
    const responseHeaders = {
      ...corsHeaders,
      'Content-Type': respContentType,
    };

    if (respContentType.includes('text/event-stream')) {
      responseHeaders['Cache-Control'] = 'no-cache, no-transform';
      responseHeaders['Connection'] = 'keep-alive';
      responseHeaders['X-Accel-Buffering'] = 'no';
    }

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      return new Response(JSON.stringify({ error: 'Upstream provider timed out.' }), {
        status: 504,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders,
        },
      });
    }
    return new Response(JSON.stringify({ error: 'Internal gateway error: ' + error.message }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders,
      },
    });
  }
}
