import {
  buildCorsHeaders,
  fetchWithTimeout,
  formatSafeUpstreamError,
  getSanitizedApiKey,
  handleOptionsRequest,
  verifyRequestAccess,
} from "../lib/security";

export async function onRequestPost(context: any) {
  const { request, env } = context;
  const corsHeaders = buildCorsHeaders(request, env);

  const accessError = verifyRequestAccess(request, env);
  if (accessError) return accessError;

  let lang = "zh";
  try {
    const body = await request.json().catch(() => ({}));
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    const depth = body?.depth || "standard";
    lang = body?.lang === "en" ? "en" : "zh";

    if (!prompt || prompt.length > 6000) {
      return new Response(
        JSON.stringify({
          error:
            lang === "en"
              ? "Prompt must be 1–6000 characters."
              : "分析请求内容不能为空且不得超过 6000 字符。",
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    const apiKey = getSanitizedApiKey(env);
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error:
            lang === "en"
              ? "GEMINI_API_KEY is not configured in Cloudflare Pages Environment variables."
              : "Cloudflare Pages 环境变量中未配置 GEMINI_API_KEY。请在控制台 Settings -> Environment variables 中添加 GEMINI_API_KEY 并重新部署。",
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    const isEn = lang === "en";
    const depthInstruction = isEn
      ? depth === "concise"
        ? "Write a crisp investment memo under 350 words focusing on key takeaways."
        : depth === "institutional"
        ? "Write an institutional buy-side deep-dive unpacking unit economics and Markdown comparison tables."
        : "Write a well-structured buy-side equity research section using subheadings, bullets, and Markdown tables where appropriate."
      : depth === "concise"
      ? "请采用精炼高密度的投研备忘录风格，控制在 300-450 字以内，直击关键结论与核心数字。"
      : depth === "institutional"
      ? "请采用机构买方深度研究报告风格，详尽拆解底层商业逻辑、单位经济模型与量化比较，在合适处使用 Markdown 表格对比关键指标。"
      : "请采用结构清晰的买方投研分析风格，兼顾深度与可读性，善用小标题、要点列表和必要的 Markdown 表格。";

    const systemText = isEn
      ? `You are a senior buy-side equity research analyst with 15 years of institutional experience. Respond strictly in English in an objective, analytical tone. ${depthInstruction}`
      : `你是一位拥有 15 年买方投研经验的资深股票分析师。请严格使用简体中文，以客观、理性、直击本质的专业语气回答。${depthInstruction}`;

    const candidateModels = [env?.GEMINI_MODEL, "gemini-4-hydrogen", "gemini-3.1-flash-lite"].filter(
      Boolean
    );
    let generatedText = "";
    let usedModel = "";
    let lastStatus: number | undefined;
    let timedOut = false;

    for (const model of candidateModels) {
      try {
        const res = await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
              "User-Agent": "aistudio-build",
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              systemInstruction: { parts: [{ text: systemText }] },
            }),
          },
          24_000
        );

        if (!res.ok) {
          lastStatus = res.status;
          console.error(`[analyze] Upstream model ${model} failed with status ${res.status}`);
          continue;
        }
        const data: any = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          generatedText = text;
          usedModel = model;
          break;
        }
      } catch (err: any) {
        if (err?.name === "AbortError") {
          timedOut = true;
        }
        console.error(`[analyze] Request error for model ${model}:`, err?.name || "UnknownError");
      }
    }

    if (!generatedText) {
      return new Response(
        JSON.stringify({ error: formatSafeUpstreamError(lastStatus, lang, timedOut && !lastStatus) }),
        {
          status: lastStatus && lastStatus >= 400 && lastStatus < 500 ? lastStatus : timedOut ? 504 : 502,
          headers: corsHeaders,
        }
      );
    }

    return new Response(JSON.stringify({ text: generatedText, model: usedModel }), {
      headers: corsHeaders,
    });
  } catch (error: any) {
    console.error("[analyze] Unexpected error:", error?.name || "UnknownError");
    return new Response(JSON.stringify({ error: formatSafeUpstreamError(undefined, lang) }), {
      status: 500,
      headers: corsHeaders,
    });
  }
}

export async function onRequestOptions(context: any) {
  return handleOptionsRequest(context.request, context.env, "POST, OPTIONS");
}
