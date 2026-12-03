/**
 * Zero-dependency, fail-open rate limiter for the edge API handlers.
 *
 * Strategy:
 *  - If UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are configured,
 *    use a distributed fixed-window counter via the Upstash REST API
 *    (plain fetch, no npm dependency). This works across edge instances.
 *  - Otherwise fall back to a per-instance in-memory counter. On Vercel Edge
 *    this is best-effort only (instances are distributed and ephemeral), but
 *    it still slows down trivial abuse at zero cost and zero infrastructure.
 *
 * Fail-open by design: any limiter error allows the request through. A relay
 * that bounces legitimate traffic because its limiter hiccupped is worse than
 * one that occasionally misses an abusive request. Abuse mitigation here is a
 * speed bump, not an authorization boundary.
 */

function getEnv(name) {
  try {
    if (typeof process !== 'undefined' && process.env && process.env[name]) {
      return String(process.env[name]);
    }
  } catch {
    /* edge runtimes without process */
  }
  return '';
}

/**
 * Derives a stable client identifier from proxy headers. Vercel/CDN set
 * x-forwarded-for; the left-most entry is the originating client IP.
 */
export function getClientIp(req) {
  const xff = req.headers.get('x-forwarded-for') || '';
  const first = xff.split(',')[0].trim();
  if (first) return first;
  return (
    req.headers.get('x-real-ip') ||
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-vercel-forwarded-for') ||
    'unknown'
  );
}

// Per-instance fallback store. Keyed by `${bucket}:${ip}`.
const memStore = new Map();

function memoryRateLimit(key, limit, windowSec) {
  const now = Date.now();
  const windowMs = windowSec * 1000;
  const entry = memStore.get(key);

  if (!entry || now >= entry.reset) {
    memStore.set(key, { count: 1, reset: now + windowMs });
    // Opportunistic cleanup so the map cannot grow without bound.
    if (memStore.size > 5000) {
      for (const [k, v] of memStore) {
        if (now >= v.reset) memStore.delete(k);
      }
    }
    return { allowed: true, remaining: limit - 1, reset: now + windowMs };
  }

  entry.count += 1;
  const allowed = entry.count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - entry.count),
    reset: entry.reset,
  };
}

async function upstashRateLimit(key, limit, windowSec, baseUrl, token, signal) {
  // Fixed-window counter: INCR the key, and set the TTL only when the key is
  // freshly created (EXPIRE ... NX, Redis 7.0+ / Upstash). If NX is rejected
  // the call throws and we fall back to the in-memory limiter.
  const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([
      ['INCR', key],
      ['EXPIRE', key, String(windowSec), 'NX'],
    ]),
    signal,
  });

  if (!res.ok) throw new Error(`upstash HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data) || data[0]?.error) {
    throw new Error('upstash pipeline error');
  }

  const count = Number(data[0]?.result ?? 0);
  if (!Number.isFinite(count) || count <= 0) throw new Error('upstash bad count');

  const allowed = count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - count),
    reset: Date.now() + windowSec * 1000,
  };
}

/**
 * @param {Request} req
 * @param {{ bucket: string, limit?: number, windowSec?: number }} opts
 * @returns {Promise<{ allowed: boolean, remaining: number, reset: number }>}
 */
export async function rateLimit(req, { bucket, limit = 60, windowSec = 60 }) {
  try {
    const ip = getClientIp(req);
    const key = `rl:${bucket}:${ip}`;
    const url = getEnv('UPSTASH_REDIS_REST_URL');
    const token = getEnv('UPSTASH_REDIS_REST_TOKEN');

    if (url && token) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1500);
      try {
        return await upstashRateLimit(key, limit, windowSec, url, token, controller.signal);
      } catch {
        return memoryRateLimit(key, limit, windowSec);
      } finally {
        clearTimeout(timeoutId);
      }
    }

    return memoryRateLimit(key, limit, windowSec);
  } catch {
    // Fail open: never block legitimate traffic because the limiter failed.
    return { allowed: true, remaining: limit, reset: Date.now() + windowSec * 1000 };
  }
}

export function rateLimitHeaders(result, limit) {
  const retryAfter = Math.max(0, Math.ceil((result.reset - Date.now()) / 1000));
  return {
    'X-RateLimit-Limit': String(limit),
    'X-RateLimit-Remaining': String(Math.max(0, result.remaining)),
    'Retry-After': String(retryAfter),
  };
}
