import { getSafeCorsHeaders } from './_security.js';
import { rateLimit, rateLimitHeaders } from './_rateLimit.js';

export const config = {
  runtime: 'edge',
};

// License verification is the most brute-force-sensitive endpoint: without a
// limit an attacker could try license keys at machine speed. The window is
// tight enough to make guessing impractical while leaving ample room for a
// real user retrying a typo. Fail-open like the other limiters.
const RL_BUCKET = 'verify-license';
const RL_LIMIT = 20;
const RL_WINDOW = 60;
const UPSTREAM_TIMEOUT_MS = 10_000;

async function fetchWithTimeout(url, options, timeoutMs = UPSTREAM_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Stateless license verification relay for LemonSqueezy and Gumroad Pro plugins.
 * Never logs or persists user license keys.
 */
export default async function handler(req) {
  const corsHeaders = getSafeCorsHeaders(req, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ valid: false, error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  // Brute-force speed bump. A limiter hiccup must never block a legitimate
  // verification, so this stays fail-open by design.
  const rl = await rateLimit(req, { bucket: RL_BUCKET, limit: RL_LIMIT, windowSec: RL_WINDOW });
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({ valid: false, error: 'Zu viele Anfragen. Bitte kurz warten und erneut versuchen.' }),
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

      const upstream = await fetchWithTimeout('https://api.lemonsqueezy.com/v1/licenses/validate', {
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

      const upstream = await fetchWithTimeout('https://api.gumroad.com/v2/licenses/verify', {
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
    if (err?.name === 'AbortError') {
      return new Response(
        JSON.stringify({ valid: false, error: 'Lizenz-Server antwortet nicht rechtzeitig (Timeout).' }),
        {
          status: 504,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }
    return new Response(JSON.stringify({ valid: false, error: `Lizenzprüfung fehlgeschlagen: ${err.message}` }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}
