export const config = {
  runtime: 'edge', // Vercel Edge Runtime - blitzschnell und weltweit ohne Cold Starts
};

export default async function handler(req) {
  // CORS Preflight Handling (OPTIONS Request)
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-api-endpoint',
      },
    });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const authHeader = req.headers.get('authorization');
    const customEndpoint = req.headers.get('x-api-endpoint') || 'https://router.requesty.ai/v1/chat/completions';
    const body = await req.json();

    // Weiterleitung an Requesty / Custom LLM Endpoint vom Vercel Server aus (kein Browser CORS)
    const upstreamResponse = await fetch(customEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader ? { 'Authorization': authHeader } : {}),
      },
      body: JSON.stringify(body),
    });

    const responseData = await upstreamResponse.text();

    return new Response(responseData, {
      status: upstreamResponse.status,
      headers: {
        'Content-Type': upstreamResponse.headers.get('content-type') || 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }
}
