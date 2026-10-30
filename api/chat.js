export const config = {
  runtime: 'edge',
};

// Allowed outbound domain whitelist to prevent Server-Side Request Forgery (SSRF)
const ALLOWED_DOMAINS = [
  'router.requesty.ai',
  'api.requesty.ai',
  'api.openai.com',
  'openrouter.ai',
  'api.deepseek.com',
  'api.anthropic.com',
  'civitai.com'
];

function isAllowedUrl(urlString) {
  try {
    const url = new URL(urlString);
    if (url.protocol !== 'https:') return false;
    const hostname = url.hostname.toLowerCase();
    return ALLOWED_DOMAINS.some(domain => hostname === domain || hostname.endsWith('.' + domain));
  } catch {
    return false;
  }
}

export default async function handler(req) {
  const origin = req.headers.get('origin') || '*';

  // Standard CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

  if (req.method !== 'POST') {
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

    const customEndpoint = req.headers.get('x-api-endpoint') || 'https://router.requesty.ai/v1/chat/completions';

    // SSRF Validation
    if (!isAllowedUrl(customEndpoint)) {
      return new Response(
        JSON.stringify({
          error: 'Forbidden endpoint. Only secure outbound connections to approved AI providers (Requesty, OpenAI, OpenRouter, Anthropic, DeepSeek, Civitai) are permitted.'
        }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Limit payload size to prevent DOS (max 2MB)
    const bodyText = await req.text();
    if (bodyText.length > 2 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: 'Payload too large (max 2MB)' }), {
        status: 413,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let parsedBody;
    try {
      parsedBody = JSON.parse(bodyText);
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Server-side call to upstream provider
    const upstreamResponse = await fetch(customEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(parsedBody),
    });

    const responseData = await upstreamResponse.text();

    return new Response(responseData, {
      status: upstreamResponse.status,
      headers: {
        'Content-Type': upstreamResponse.headers.get('content-type') || 'application/json',
        ...corsHeaders,
      },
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
