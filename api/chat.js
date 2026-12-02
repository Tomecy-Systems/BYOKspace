export const config = {
  runtime: 'edge',
};

function isPrivateHost(rawHostname) {
  if (!rawHostname || typeof rawHostname !== 'string') return true;
  let host = rawHostname.toLowerCase().trim();

  // Strip IPv6 enclosing brackets [::1] -> ::1
  if (host.startsWith('[') && host.endsWith(']')) {
    host = host.slice(1, -1);
  }

  // Exact names and cloud metadata endpoints
  const blockedHosts = [
    'localhost',
    '127.0.0.1',
    '0.0.0.0',
    '::1',
    '::',
    '169.254.169.254',
    'metadata.google.internal',
    'metadata.azure.com',
    'instance-data',
  ];
  if (blockedHosts.includes(host)) return true;

  // Block local / internal TLDs
  if (
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.lan') ||
    host.endsWith('.home') ||
    host.endsWith('.corp') ||
    host.endsWith('.intra')
  ) {
    return true;
  }

  // Block DNS rebinding wildcards commonly used in SSRF attacks
  if (
    host.endsWith('.nip.io') ||
    host.endsWith('.sslip.io') ||
    host.endsWith('.localtest.me') ||
    host.endsWith('.lvh.me') ||
    host.endsWith('.vcap.me') ||
    host.endsWith('.fwh.is')
  ) {
    return true;
  }

  // Pure integer / hex IP addresses (e.g. 2130706433 or 0x7f000001)
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) {
    return true;
  }

  // IPv6 checks (Link-local, Unique-local, IPv4-mapped, Loopback)
  if (host.includes(':')) {
    if (host === '::1' || host === '::') return true;
    if (/^fe[89ab]/i.test(host)) return true;
    if (/^f[cd]/i.test(host)) return true;
    if (host.startsWith('::ffff:')) {
      const ipv4Part = host.slice(7);
      return isPrivateHost(ipv4Part);
    }
    if (host.startsWith('::') || host.endsWith('::')) return true;
  }

  // IPv4 dotted quad check
  const ipMatch = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (ipMatch) {
    const [_, sA, sB, sC, sD] = ipMatch;
    // Prevent octal bypass (leading zeros like 0177.0.0.1)
    if (/^0\d+/.test(sA) || /^0\d+/.test(sB) || /^0\d+/.test(sC) || /^0\d+/.test(sD)) {
      return true;
    }
    const a = parseInt(sA, 10);
    const b = parseInt(sB, 10);
    const c = parseInt(sC, 10);
    const d = parseInt(sD, 10);

    if (a > 255 || b > 255 || c > 255 || d > 255) return true;

    if (a === 0) return true;
    if (a === 10) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 0) return true;
    if (a === 192 && b === 168) return true;
    if (a === 198 && (b === 18 || b === 19 || b === 51)) return true;
    if (a === 203 && b === 0 && c === 113) return true;
    if (a >= 224) return true;
  }

  return false;
}

function isAllowedUrl(urlString) {
  try {
    if (!urlString || typeof urlString !== 'string') return false;
    const cleanUrl = urlString.trim();
    const url = new URL(cleanUrl);
    // Enforce HTTPS to prevent transmitting API keys over unencrypted HTTP
    if (url.protocol !== 'https:') return false;
    return !isPrivateHost(url.hostname);
  } catch {
    return false;
  }
}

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
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-api-endpoint',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  };
}

export default async function handler(req) {
  const corsHeaders = getSafeCorsHeaders(req);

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

    if (customEndpoint.includes('anthropic.com') || customEndpoint.includes('mwapi.dev') || customEndpoint.endsWith('/v1/messages')) {
      const token = authHeader.replace(/^Bearer\s+/i, '');
      outboundHeaders['x-api-key'] = req.headers.get('x-api-key') || token;
      outboundHeaders['anthropic-version'] = req.headers.get('anthropic-version') || '2023-06-01';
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
