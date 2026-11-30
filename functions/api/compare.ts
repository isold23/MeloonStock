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
    const companyA = body?.companyA;
    const companyB = body?.companyB;
    lang = body?.lang === "en" ? "en" : "zh";

    if (!companyA?.name || !companyB?.name) {
      return new Response(JSON.stringify({ error: "Two companies are required" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    if (
      String(companyA.name).length > 120 ||
      String(companyB.name).length > 120 ||
      String(companyA.ticker || "").length > 40 ||
      String(companyB.ticker || "").length > 40
    ) {
      return new Response(JSON.stringify({ error: "Invalid company parameter length" }), {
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
      ? `Perform a buy-side side-by-side fundamental comparison in English:
Company A: ${companyA.name} (${companyA.ticker}) - Industry: ${companyA.industry || "General"}
Company B: ${companyB.name} (${companyB.ticker}) - Industry: ${companyB.industry || "General"}

Structure with Markdown table: Executive Difference Summary, Comparison Matrix, Outperformance Scenarios, Allocation Takeaway.`
      : `请对以下两家上市公司进行专业买方视角的横向深度对比研究（简体中文）：
标的 A：${companyA.name} (${companyA.ticker}) - 行业：${companyA.industry || "综合"}
标的 B：${companyB.name} (${companyB.ticker}) - 行业：${companyB.industry || "综合"}

请按以下结构输出完整 Markdown 对比报告：
1. **核心差异一句话总结**
2. **关键维度对比矩阵**（使用 Markdown 表格）
3. **谁在什么市场环境下更占优？**
4. **最终配置建议与关键观察指标**`;

    const candidateModels = [env?.GEMINI_MODEL, "gemini-4-hydrogen", "gemini-3.1-flash-lite"].filter(
      Boolean
    );
    let generatedText = "";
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
                      ? "You are a portfolio director comparing two equities in English with Markdown tables."
                      : "你是一位管理多空股票组合的投资总监，擅长横向对比两家公司拆解相对价值。请使用中文和规范 Markdown 表格。",
                  },
                ],
              },
              generationConfig: {
                thinkingConfig: { thinkingLevel: "LOW" },
              },
            }),
          },
          24_000
        );

        if (!res.ok) {
          lastStatus = res.status;
          console.error(`[compare] Upstream model ${model} failed with status ${res.status}`);
          continue;
        }
        const data: any = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          generatedText = text;
          break;
        }
      } catch (err: any) {
        if (err?.name === "AbortError") {
          timedOut = true;
        }
        console.error(`[compare] Request error for model ${model}:`, err?.name || "UnknownError");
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
    return new Response(JSON.stringify({ text: generatedText }), {
      headers: corsHeaders,
    });
  } catch (error: any) {
    console.error("[compare] Unexpected error:", error?.name || "UnknownError");
    return new Response(JSON.stringify({ error: formatSafeUpstreamError(undefined, lang) }), {
      status: 500,
      headers: corsHeaders,
    });
  }
}

export async function onRequestOptions(context: any) {
  return handleOptionsRequest(context.request, context.env, "POST, OPTIONS");
}
