import { buildCorsHeaders, getSanitizedApiKey } from "../lib/security";

export async function onRequestGet(context: any) {
  const { request, env } = context;
  const apiKey = getSanitizedApiKey(env);
  return new Response(
    JSON.stringify({
      status: "healthy",
      platform: "cloudflare-pages",
      hasApiKey: Boolean(apiKey),
    }),
    {
      headers: buildCorsHeaders(request, env),
    }
  );
}
