/**
 * Shared security helpers for all edge API handlers.
 *
 * Centralizes:
 *  - SSRF protection (private-host denylist + provider allowlist)
 *  - CORS origin validation
 *
 * The underscore prefix keeps this file from being routed as an API endpoint.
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
 * String/structure-based private-network detection.
 * Note: this inspects the hostname only. On its own it cannot stop a
 * public domain whose DNS record points at an internal IP (DNS rebinding).
 * That gap is closed by the provider allowlist below, which is the primary
 * SSRF defense. This function remains as defense-in-depth.
 */
export function isPrivateHost(rawHostname) {
  if (!rawHostname || typeof rawHostname !== 'string') return true;
  let host = rawHostname.toLowerCase().trim();

  // Strip IPv6 enclosing brackets [::1] -> ::1
  if (host.startsWith('[') && host.endsWith(']')) {
    host = host.slice(1, -1);
  }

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

  // Block DNS rebinding wildcard services commonly abused for SSRF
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

  // IPv4 dotted check (supports 4-part dotted quads as well as 2/3-part shorthands like 127.1 or 192.168.1)
  if (/^(?:\d+|0x[0-9a-f]+)(?:\.(?:\d+|0x[0-9a-f]+)){1,3}$/i.test(host)) {
    const parts = host.split('.');
    // Prevent octal/hex bypasses (e.g. 0177.0.0.1, 0x7f.1)
    if (parts.some((p) => /^0\d+/.test(p) || /^0x/i.test(p))) {
      return true;
    }

    const nums = parts.map((p) => parseInt(p, 10));
    let a, b, c, d;
    if (nums.length === 4) {
      [a, b, c, d] = nums;
      if (a > 255 || b > 255 || c > 255 || d > 255) return true;
    } else if (nums.length === 3) {
      if (nums[0] > 255 || nums[1] > 255 || nums[2] > 65535) return true;
      [a, b] = nums;
      c = (nums[2] >> 8) & 0xff;
      d = nums[2] & 0xff;
    } else {
      if (nums[0] > 255 || nums[1] > 16777215) return true;
      a = nums[0];
      b = (nums[1] >> 16) & 0xff;
      c = (nums[1] >> 8) & 0xff;
      d = nums[1] & 0xff;
    }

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

/**
 * Registrable-domain allowlist for the BYOK chat/image relay.
 *
 * A host is accepted when it exactly equals an entry or is a subdomain of one
 * (host === entry || host.endsWith('.' + entry)). This is the primary SSRF
 * defense: an attacker-controlled domain pointing at an internal IP will not
 * be on this list, so the relay refuses to connect regardless of DNS.
 *
 * Extend at deploy time with the ALLOWED_CHAT_HOSTS env var
 * (comma-separated registrable domains), without changing code.
 */
const DEFAULT_ALLOWED_CHAT_HOSTS = [
  'kie.ai',
  'openai.com',
  'azure.com',
  'anthropic.com',
  'mwapi.dev',
  'requesty.ai',
  'openrouter.ai',
  'groq.com',
  'mistral.ai',
  'deepseek.com',
  'together.ai',
  'together.xyz',
  'fireworks.ai',
  'perplexity.ai',
  'x.ai',
  'cohere.com',
  'cohere.ai',
  'googleapis.com',
  'anyscale.com',
  'lepton.ai',
  'novita.ai',
  'hyperbolic.xyz',
  'sambanova.ai',
  'sambanovacloud.com',
  'cerebras.ai',
  'nebius.ai',
  'nebius.com',
  'siliconflow.cn',
  'siliconflow.com',
  'moonshot.cn',
  'moonshot.ai',
  'ai21.com',
  'voyageai.com',
  'jina.ai',
  '1min.ai',
  'nvidia.com',
  'llmsrelay.com',
];

function getAllowedChatHosts() {
  const extra = getEnv('ALLOWED_CHAT_HOSTS')
    .split(',')
    .map((h) => h.trim().toLowerCase().replace(/^\.+/, '').replace(/\.+$/, ''))
    .filter(Boolean);
  return new Set([...DEFAULT_ALLOWED_CHAT_HOSTS, ...extra]);
}

function isHostOnAllowlist(host) {
  const allowed = getAllowedChatHosts();
  const h = host.toLowerCase();
  for (const domain of allowed) {
    if (h === domain || h.endsWith('.' + domain)) return true;
  }
  return false;
}

/**
 * Validates an outbound chat/image endpoint before the relay connects.
 * Requires: parseable URL, HTTPS, not a private host, and on the allowlist.
 */
export function isAllowedChatEndpoint(urlString) {
  try {
    if (!urlString || typeof urlString !== 'string') return false;
    const url = new URL(urlString.trim());
    if (url.protocol !== 'https:') return false;
    if (isPrivateHost(url.hostname)) return false;
    if (!isHostOnAllowlist(url.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Computes CORS headers from a validated origin.
 *
 * Allowed origins:
 *  - same host as the request (the app on its own domain)
 *  - localhost / 127.0.0.1 (local development)
 *  - any origin listed in the ALLOWED_ORIGINS env var (comma-separated)
 *  - *.vercel.app ONLY outside production (preview deployments)
 *
 * In production the *.vercel.app wildcard is disabled so arbitrary Vercel
 * apps cannot call these endpoints; the production domain is covered by the
 * same-host check and/or ALLOWED_ORIGINS.
 */
export function getSafeCorsHeaders(req, allowedMethods = 'GET, POST, OPTIONS', extraAllowHeaders = '') {
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');

  const vercelEnv = getEnv('VERCEL_ENV');
  const allowVercelPreview = vercelEnv !== 'production';

  const explicitOrigins = new Set(
    getEnv('ALLOWED_ORIGINS')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean)
  );

  let allowOrigin = 'null';

  if (!origin) {
    // Non-browser / same-origin requests without an Origin header
    allowOrigin = '*';
  } else {
    try {
      const originUrl = new URL(origin);
      const isSameHost = originUrl.host === host;
      const isLocalhost =
        originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1';
      const isExplicit = explicitOrigins.has(origin);
      const isVercelPreview =
        allowVercelPreview && originUrl.hostname.endsWith('.vercel.app');

      if (isSameHost || isLocalhost || isExplicit || isVercelPreview) {
        allowOrigin = origin;
      }
    } catch {
      allowOrigin = 'null';
    }
  }

  const allowHeaders = ['Content-Type'];
  if (extraAllowHeaders) allowHeaders.push(extraAllowHeaders);

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': allowedMethods,
    'Access-Control-Allow-Headers': allowHeaders.join(', '),
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  };
}
