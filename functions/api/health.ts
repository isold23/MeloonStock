import { buildCorsHeaders } from "../lib/security";

export async function onRequestGet(context: any) {
  const { request, env } = context;
  const hasKey = Boolean(env?.GEMINI_API_KEY);
  return new Response(
    JSON.stringify({
      status: "healthy",
      platform: "cloudflare-pages",
      hasApiKey: hasKey,
    }),
    {
      headers: buildCorsHeaders(request, env),
    }
  );
}
