const DEFAULT_ALLOWED_ORIGINS = [
  'https://stock.meloon.top',
  'https://www.stock.meloon.top',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:8788',
  'http://127.0.0.1:8788',
];

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 60;
const ipWindowMap = new Map<string, { count: number; resetAt: number }>();

function getAllowedOrigins(request: Request, env: any): string[] {
  const sameOrigin = new URL(request.url).origin;
  const extra =
    typeof env?.ALLOWED_ORIGINS === 'string'
      ? env.ALLOWED_ORIGINS.split(',')
          .map((s: string) => s.trim())
          .filter(Boolean)
      : [];
  return Array.from(new Set([sameOrigin, ...DEFAULT_ALLOWED_ORIGINS, ...extra]));
}

export function isOriginAllowed(origin: string | null, request: Request, env: any): boolean {
  if (!origin) return false;
  const allowed = getAllowedOrigins(request, env);
  if (allowed.includes(origin)) return true;

  // Allow Cloudflare Pages preview subdomains if needed for the same deployment
  try {
    const parsed = new URL(origin);
    const reqUrl = new URL(request.url);
    if (parsed.hostname === reqUrl.hostname) return true;
    if (parsed.protocol === 'https:' && parsed.hostname.endsWith('.pages.dev') && reqUrl.hostname.endsWith('.pages.dev')) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function buildCorsHeaders(request: Request, env: any): Record<string, string> {
  const origin = request.headers.get('Origin');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Vary: 'Origin',
  };
  if (origin && isOriginAllowed(origin, request, env)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

export function handleOptionsRequest(request: Request, env: any, methods = 'POST, OPTIONS'): Response {
  const origin = request.headers.get('Origin');
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': methods,
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (origin && isOriginAllowed(origin, request, env)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return new Response(null, { status: 204, headers });
}

export function verifyRequestAccess(request: Request, env: any): Response | null {
  const origin = request.headers.get('Origin');
  const referer = request.headers.get('Referer');
  const corsHeaders = buildCorsHeaders(request, env);

  if (origin) {
    if (!isOriginAllowed(origin, request, env)) {
      return new Response(JSON.stringify({ error: 'Forbidden origin' }), {
        status: 403,
        headers: corsHeaders,
      });
    }
  } else if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!isOriginAllowed(refOrigin, request, env)) {
        return new Response(JSON.stringify({ error: 'Forbidden referer' }), {
          status: 403,
          headers: corsHeaders,
        });
      }
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid referer' }), {
        status: 403,
        headers: corsHeaders,
      });
    }
  } else {
    return new Response(JSON.stringify({ error: 'Origin header required' }), {
      status: 403,
      headers: corsHeaders,
    });
  }

  // Lightweight per-isolate IP rate limiter (complement with Cloudflare WAF Rate Limiting rules)
  const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
  const now = Date.now();
  const entry = ipWindowMap.get(clientIp);
  if (!entry || now > entry.resetAt) {
    if (ipWindowMap.size > 2000) {
      ipWindowMap.clear();
    }
    ipWindowMap.set(clientIp, { count: 1, resetAt: now + RATE_WINDOW_MS });
  } else {
    entry.count += 1;
    if (entry.count > RATE_MAX_REQUESTS) {
      return new Response(JSON.stringify({ error: 'Too many requests. Please try again shortly.' }), {
        status: 429,
        headers: corsHeaders,
      });
    }
  }

  return null;
}

export function formatSafeUpstreamError(status: number | undefined, lang: string): string {
  const isEn = lang === 'en';
  if (status === 401 || status === 403) {
    return isEn
      ? 'Upstream AI authentication failed. Please check server GEMINI_API_KEY configuration.'
      : 'AI 服务密钥认证失败，请检查服务端 GEMINI_API_KEY 配置。';
  }
  if (status === 429) {
    return isEn
      ? 'AI service rate limit reached. Please retry shortly.'
      : 'AI 服务请求过于频繁，请稍后重试。';
  }
  return isEn
    ? 'AI service is temporarily unavailable. Please try again later.'
    : 'AI 服务暂时不可用，请稍后重试。';
}
