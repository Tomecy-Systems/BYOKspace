export const config = {
  runtime: 'edge',
};

function isPrivateHost(hostname) {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '169.254.169.254' ||
    host === 'metadata.google.internal' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.lan')
  ) {
    return true;
  }
  const ipMatch = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (ipMatch) {
    const a = parseInt(ipMatch[1], 10);
    const b = parseInt(ipMatch[2], 10);
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
  }
  return false;
}

function isAllowedUrl(urlString) {
  try {
    if (!urlString || typeof urlString !== 'string') return false;
    const cleanUrl = urlString.trim();
    const url = new URL(cleanUrl);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    return !isPrivateHost(url.hostname);
  } catch {
    return false;
  }
}

export default async function handler(req) {
  const origin = req.headers.get('origin') || '*';

  // Standard CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-api-endpoint',
    'X-Content-Type-Options': 'nosniff',
  };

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

  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Missing or invalid Authorization header.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const rawEndpoint = req.headers.get('x-api-endpoint');
    const customEndpoint = (rawEndpoint && rawEndpoint.trim() && rawEndpoint !== 'undefined' && rawEndpoint !== 'null')
      ? rawEndpoint.trim()
      : 'https://api.kie.ai/openai/v1/chat/completions';

    // SSRF Validation
    if (!isAllowedUrl(customEndpoint)) {
      return new Response(
        JSON.stringify({
          error: `Forbidden endpoint (${customEndpoint}). Outbound connections to private or non-HTTPS networks are restricted for security.`
        }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const outboundHeaders = {
      'Authorization': authHeader,
    };

    if (customEndpoint.includes('anthropic.com')) {
      const token = authHeader.replace(/^Bearer\s+/i, '');
      outboundHeaders['x-api-key'] = token;
      outboundHeaders['anthropic-version'] = '2023-06-01';
    }

    let upstreamBody = undefined;
    const MAX_SIZE = 10 * 1024 * 1024; // 10MB limit for image payloads

    if (req.method === 'POST') {
      const contentType = req.headers.get('content-type') || 'application/json';
      const isMultipart = contentType.includes('multipart/form-data');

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

    // Server-side call to upstream provider
    const upstreamResponse = await fetch(customEndpoint, {
      method: req.method,
      headers: outboundHeaders,
      body: upstreamBody,
    });

    const contentType = upstreamResponse.headers.get('content-type') || 'application/json';
    const responseHeaders = {
      ...corsHeaders,
      'Content-Type': contentType,
    };

    if (contentType.includes('text/event-stream')) {
      responseHeaders['Cache-Control'] = 'no-cache, no-transform';
      responseHeaders['Connection'] = 'keep-alive';
      responseHeaders['X-Accel-Buffering'] = 'no';
    }

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      headers: responseHeaders,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Internal gateway error: ' + error.message }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders,
      },
    });
  }
}
