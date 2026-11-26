export const config = {
  runtime: 'edge',
};

/**
 * Stateless license verification relay for LemonSqueezy and Gumroad Pro plugins.
 * Never logs or persists user license keys.
 */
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
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ valid: false, error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json().catch(() => null);
    const licenseKey = String(body?.licenseKey || '').trim().slice(0, 256);
    const provider = String(body?.provider || 'lemonsqueezy').toLowerCase().trim().slice(0, 50);
    const productId = String(body?.productId || '').trim().slice(0, 100);
    const instanceName = String(body?.instanceName || 'Byokspace Browser').trim().slice(0, 100);

    if (!licenseKey) {
      return new Response(JSON.stringify({ valid: false, error: 'Kein Lizenzschlüssel angegeben.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (provider === 'lemonsqueezy') {
      const params = new URLSearchParams({ license_key: licenseKey });
      if (instanceName) params.set('instance_name', instanceName);

      const upstream = await fetch('https://api.lemonsqueezy.com/v1/licenses/validate', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      const data = await upstream.json().catch(() => ({}));
      const matchesProduct = !productId || String(data?.meta?.product_id || '') === productId;
      const valid = Boolean(data?.valid) && matchesProduct;

      return new Response(
        JSON.stringify({
          valid,
          provider: 'lemonsqueezy',
          status: data?.license_key?.status || (valid ? 'active' : 'invalid'),
          expiresAt: data?.license_key?.expires_at || null,
          error: valid
            ? null
            : !matchesProduct
            ? 'Lizenzschlüssel gehört nicht zu diesem Plugin-Produkt.'
            : data?.error || 'Lizenzschlüssel ungültig oder abgelaufen.',
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (provider === 'gumroad') {
      if (!productId) {
        return new Response(JSON.stringify({ valid: false, error: 'Gumroad benötigt eine "productId".' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const params = new URLSearchParams({
        product_id: productId,
        license_key: licenseKey,
        increment_uses_count: 'false',
      });

      const upstream = await fetch('https://api.gumroad.com/v2/licenses/verify', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      const data = await upstream.json().catch(() => ({}));
      const valid = Boolean(data?.success) && !data?.purchase?.refunded && !data?.purchase?.chargebacked;

      return new Response(
        JSON.stringify({
          valid,
          provider: 'gumroad',
          status: valid ? 'active' : 'invalid',
          expiresAt: data?.purchase?.subscription_ended_at || null,
          error: valid ? null : data?.message || 'Gumroad-Lizenzschlüssel ungültig.',
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(JSON.stringify({ valid: false, error: `Unbekannter Lizenz-Provider: ${provider}` }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ valid: false, error: `Lizenzprüfung fehlgeschlagen: ${err.message}` }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}
