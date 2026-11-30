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

export function getSanitizedApiKey(env: any): string {
  const raw =
    env?.GEMINI_API_KEY ||
    (typeof process !== 'undefined' ? process.env?.GEMINI_API_KEY : '') ||
    '';
  const cleaned = String(raw).replace(/[\r\n\s]+/g, '');
  if (!cleaned || cleaned === 'MY_GEMINI_API_KEY') {
    return '';
  }
  return cleaned;
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 24_000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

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

  try {
    const parsed = new URL(origin);
    const reqUrl = new URL(request.url);
    if (parsed.hostname === reqUrl.hostname) return true;
    if (
      parsed.protocol === 'https:' &&
      parsed.hostname.endsWith('.pages.dev') &&
      reqUrl.hostname.endsWith('.pages.dev')
    ) {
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

export function handleOptionsRequest(
  request: Request,
  env: any,
  methods = 'POST, OPTIONS'
): Response {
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
      return new Response(
        JSON.stringify({ error: 'Too many requests. Please try again shortly.' }),
        {
          status: 429,
          headers: corsHeaders,
        }
      );
    }
  }

  return null;
}

export function formatSafeUpstreamError(
  status: number | undefined,
  lang: string,
  timedOut = false
): string {
  const isEn = lang === 'en';
  if (timedOut) {
    return isEn
      ? 'Upstream AI model timed out. Please retry or check network connectivity.'
      : 'AI 模型响应超时，请点击重试。';
  }
  if (status === 400) {
    return isEn
      ? 'Upstream AI rejected the request or API key format (HTTP 400). Verify your GEMINI_API_KEY is valid for Generative Language API.'
      : 'AI 接口拒绝请求（HTTP 400），请确认 GEMINI_API_KEY 是否有效且未受限（需支持 Generative Language API，不要设置 HTTP 来源限制）。';
  }
  if (status === 401 || status === 403) {
    return isEn
      ? 'Upstream AI authentication failed (HTTP 401/403). Check key permissions and remove HTTP referrer restrictions on server-side keys.'
      : 'AI 接口鉴权失败（HTTP 401/403）：请检查 GEMINI_API_KEY 权限，并确保未在 Google Cloud 中开启网站 Referer 白名单限制。';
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
