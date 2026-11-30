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
    const company = body?.company;
    const reportsContext = typeof body?.reportsContext === "string" ? body.reportsContext : "";
    lang = body?.lang === "en" ? "en" : "zh";

    if (!company?.name || !company?.ticker) {
      return new Response(JSON.stringify({ error: "Company info is required" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    if (String(company.name).length > 120 || String(company.ticker).length > 40) {
      return new Response(JSON.stringify({ error: "Invalid company metadata length" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const apiKey = getSanitizedApiKey(env);
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error:
            lang === "en"
              ? "GEMINI_API_KEY is not configured in Cloudflare Pages Environment variables."
              : "Cloudflare Pages 环境变量中未配置 GEMINI_API_KEY。",
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    const isEn = lang === "en";
    const prompt = isEn
      ? `Based on the following company profile and generated analysis context, produce a concise buy-side executive synthesis and 5-axis fundamental profile in English.
Company: ${company.name} (${company.ticker})
Industry: ${company.industry || "General"}
${reportsContext ? `\nAnalysis Context:\n${reportsContext.slice(0, 6000)}` : ""}

Return strict JSON with integer scores (1-10) for these 5 axes: Economic Moat, Growth Momentum, Financial Health, Industry Tailwinds, Valuation Margin of Safety.`
      : `请基于以下公司信息及已完成的分析内容，生成一份高度凝练的买方执行摘要与五维基本面画像（简体中文）。
公司名称：${company.name}
股票代码：${company.ticker}
所属行业：${company.industry || "综合"}
${reportsContext ? `\n已生成分析摘要参考：\n${reportsContext.slice(0, 6000)}` : ""}

请严格按 JSON 结构输出，所有评分（1-10分，整数）必须有明确基本面理由支撑：商业护城河、成长动能、财务健康、行业景气、估值安全边际。`;

    const candidateModels = [env?.GEMINI_MODEL, "gemini-4-hydrogen", "gemini-3.1-flash-lite"].filter(
      Boolean
    );
    let parsed: any = null;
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
              systemInstruction: {
                parts: [
                  {
                    text: isEn
                      ? "You are a Chief Investment Officer. Return valid JSON in English."
                      : "你是机构投资委员会首席分析师，请用中文返回规范 JSON。",
                  },
                ],
              },
              generationConfig: {
                thinkingConfig: { thinkingLevel: "LOW" },
                responseMimeType: "application/json",
                responseSchema: {
                  type: "OBJECT",
                  properties: {
                    oneLineThesis: { type: "STRING" },
                    moatType: { type: "STRING" },
                    dimensions: {
                      type: "ARRAY",
                      items: {
                        type: "OBJECT",
                        properties: {
                          label: { type: "STRING" },
                          score: { type: "INTEGER" },
                          reason: { type: "STRING" },
                        },
                        required: ["label", "score", "reason"],
                      },
                    },
                    bullCatalysts: { type: "ARRAY", items: { type: "STRING" } },
                    bearRisks: { type: "ARRAY", items: { type: "STRING" } },
                    trackingMetrics: { type: "ARRAY", items: { type: "STRING" } },
                  },
                  required: [
                    "oneLineThesis",
                    "moatType",
                    "dimensions",
                    "bullCatalysts",
                    "bearRisks",
                    "trackingMetrics",
                  ],
                },
              },
            }),
          },
          24_000
        );

        if (!res.ok) {
          lastStatus = res.status;
          console.error(`[synthesize] Upstream model ${model} failed with status ${res.status}`);
          continue;
        }
        const data: any = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          parsed = JSON.parse(text);
          usedModel = model;
          break;
        }
      } catch (err: any) {
        if (err?.name === "AbortError") {
          timedOut = true;
        }
        console.error(`[synthesize] Request error for model ${model}:`, err?.name || "UnknownError");
      }
    }

    if (!parsed) {
      return new Response(
        JSON.stringify({ error: formatSafeUpstreamError(lastStatus, lang, timedOut && !lastStatus) }),
        {
          status: lastStatus && lastStatus >= 400 && lastStatus < 500 ? lastStatus : timedOut ? 504 : 502,
          headers: corsHeaders,
        }
      );
    }
    return new Response(JSON.stringify({ synthesis: parsed, model: usedModel }), {
      headers: corsHeaders,
    });
  } catch (error: any) {
    console.error("[synthesize] Unexpected error:", error?.name || "UnknownError");
    return new Response(JSON.stringify({ error: formatSafeUpstreamError(undefined, lang) }), {
      status: 500,
      headers: corsHeaders,
    });
  }
}

export async function onRequestOptions(context: any) {
  return handleOptionsRequest(context.request, context.env, "POST, OPTIONS");
}
