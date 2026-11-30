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
    const question = typeof body?.question === "string" ? body.question.trim() : "";
    const history = Array.isArray(body?.history) ? body.history : [];
    const contextSummary = typeof body?.contextSummary === "string" ? body.contextSummary : "";
    lang = body?.lang === "en" ? "en" : "zh";

    if (!company?.name || !question) {
      return new Response(JSON.stringify({ error: "Company and question are required" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    if (question.length > 1500 || String(company.name).length > 120) {
      return new Response(
        JSON.stringify({
          error:
            lang === "en"
              ? "Question exceeds maximum allowed length."
              : "追问内容过长，请控制在 1500 字符以内。",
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
              : "Cloudflare Pages 环境变量中未配置 GEMINI_API_KEY。",
        }),
        { status: 400, headers: corsHeaders }
      );
    }

    const isEn = lang === "en";
    const historyText =
      history.length > 0
        ? history
            .slice(-6)
            .map(
              (m: any) =>
                `${m.role === "user" ? "Investor" : "Analyst"}: ${String(m.content || "").slice(0, 1000)}`
            )
            .join("\n\n")
        : "";

    const prompt = isEn
      ? `Subject Company: ${company.name} (${company.ticker}), Industry: ${company.industry || "General"}
${contextSummary ? `\nReport Summary Context:\n${contextSummary.slice(0, 4500)}` : ""}
${historyText ? `\nHistory:\n${historyText}` : ""}

Follow-up Question: ${question}`
      : `当前研究标的：${company.name} (${company.ticker})，所属行业：${company.industry || "综合"}
${contextSummary ? `\n已有研报背景摘要：\n${contextSummary.slice(0, 4500)}` : ""}
${historyText ? `\n历史对话上下文：\n${historyText}` : ""}

投资者最新追问：${question}`;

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
                      ? "You are a senior buy-side sector analyst answering a follow-up question in English with clean Markdown."
                      : "你是一位买方资深行业研究员，正在就特定上市公司的投资细节回答基金经理的追问，使用简体中文和 Markdown 排版。",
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
          console.error(`[followup] Upstream model ${model} failed with status ${res.status}`);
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
        console.error(`[followup] Request error for model ${model}:`, err?.name || "UnknownError");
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
    console.error("[followup] Unexpected error:", error?.name || "UnknownError");
    return new Response(JSON.stringify({ error: formatSafeUpstreamError(undefined, lang) }), {
      status: 500,
      headers: corsHeaders,
    });
  }
}

export async function onRequestOptions(context: any) {
  return handleOptionsRequest(context.request, context.env, "POST, OPTIONS");
}
