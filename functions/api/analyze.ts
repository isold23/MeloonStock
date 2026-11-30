import {
  buildCorsHeaders,
  fetchWithTimeout,
  formatSafeUpstreamError,
  getSanitizedApiKey,
  handleOptionsRequest,
  verifyRequestAccess,
} from "../lib/security";

interface BatchStepInput {
  id: number;
  title: string;
  prompt: string;
}

export async function onRequestPost(context: any) {
  const { request, env } = context;
  const corsHeaders = buildCorsHeaders(request, env);

  const accessError = verifyRequestAccess(request, env);
  if (accessError) return accessError;

  let lang = "zh";
  try {
    const body = await request.json().catch(() => ({}));
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    const rawSteps = Array.isArray(body?.steps) ? body.steps : [];
    const isBatch = rawSteps.length > 0;
    const depth = body?.depth || "standard";
    lang = body?.lang === "en" ? "en" : "zh";

    if (isBatch) {
      if (rawSteps.length > 5) {
        return new Response(
          JSON.stringify({
            error:
              lang === "en"
                ? "Too many dimensions in one batch (max 5)."
                : "单批请求维度数量超过上限（最多 5 个）。",
          }),
          { status: 400, headers: corsHeaders }
        );
      }
      for (const item of rawSteps) {
        if (
          typeof item?.id !== "number" ||
          typeof item?.title !== "string" ||
          typeof item?.prompt !== "string" ||
          !item.prompt.trim() ||
          item.prompt.length > 4000 ||
          item.title.length > 160
        ) {
          return new Response(
            JSON.stringify({
              error:
                lang === "en"
                  ? "Invalid batch step payload."
                  : "批量分析参数格式无效。",
            }),
            { status: 400, headers: corsHeaders }
          );
        }
      }
    } else if (!prompt || prompt.length > 6000) {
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
    const thinkingLevel = depth === "institutional" ? "MEDIUM" : "LOW";
    const depthInstruction = isEn
      ? depth === "concise"
        ? "Write a crisp investment memo under 300 words per section focusing on key takeaways."
        : depth === "institutional"
        ? "Write an institutional buy-side deep-dive unpacking unit economics and Markdown comparison tables."
        : "Write a well-structured buy-side equity research section using subheadings, bullets, and Markdown tables where appropriate."
      : depth === "concise"
      ? "请采用精炼高密度的投研备忘录风格，每节控制在 300-450 字以内，直击关键结论与核心数字。"
      : depth === "institutional"
      ? "请采用机构买方深度研究报告风格，详尽拆解底层商业逻辑、单位经济模型与量化比较，在合适处使用 Markdown 表格对比关键指标。"
      : "请采用结构清晰的买方投研分析风格，兼顾深度与可读性，善用小标题、要点列表和必要的 Markdown 表格。";

    const systemText = isEn
      ? `You are a senior buy-side equity research analyst with 15 years of institutional experience. Respond strictly in English in an objective, analytical tone. ${depthInstruction}`
      : `你是一位拥有 15 年买方投研经验的资深股票分析师。请严格使用简体中文，以客观、理性、直击本质的专业语气回答。${depthInstruction}`;

    const steps: BatchStepInput[] = rawSteps;
    const requestPrompt = isBatch
      ? isEn
        ? `Analyze each of the following ${steps.length} dimensions thoroughly and independently. Return strict JSON containing a "chapters" array with one item per requested dimension id, where "content" is rich Markdown (do not repeat the main chapter title at the top of content):\n\n${steps
            .map((s) => `### Dimension ${s.id}: ${s.title}\n${s.prompt}`)
            .join("\n\n")}`
        : `请严格按以下 ${steps.length} 个投研维度逐一深入分析，并返回规范 JSON（包含 chapters 数组，每个元素对应请求的 id，content 为完整的 Markdown 正文分析，正文中无需重复章节大标题）：\n\n${steps
            .map((s) => `### 维度 ${s.id}：${s.title}\n${s.prompt}`)
            .join("\n\n")}`
      : prompt;

    const generationConfig: Record<string, any> = {
      thinkingConfig: { thinkingLevel },
    };

    if (isBatch) {
      generationConfig.responseMimeType = "application/json";
      generationConfig.responseSchema = {
        type: "OBJECT",
        properties: {
          chapters: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                id: { type: "INTEGER" },
                content: { type: "STRING" },
              },
              required: ["id", "content"],
            },
          },
        },
        required: ["chapters"],
      };
    }

    const candidateModels = [env?.GEMINI_MODEL, "gemini-4-hydrogen", "gemini-3.1-flash-lite"].filter(
      Boolean
    );
    let generatedText = "";
    let parsedChapters: Array<{ id: number; content: string }> | null = null;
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
              contents: [{ parts: [{ text: requestPrompt }] }],
              systemInstruction: { parts: [{ text: systemText }] },
              generationConfig,
            }),
          },
          28_000
        );

        if (!res.ok) {
          lastStatus = res.status;
          console.log(`[analyze] Upstream model ${model} returned status ${res.status}`);
          continue;
        }
        const data: any = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) continue;

        if (isBatch) {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed?.chapters) && parsed.chapters.length > 0) {
            parsedChapters = parsed.chapters;
            usedModel = model;
            break;
          }
        } else {
          generatedText = text;
          usedModel = model;
          break;
        }
      } catch (err: any) {
        if (err?.name === "AbortError") {
          timedOut = true;
        }
        console.log(`[analyze] Request error for model ${model}:`, err?.name || "UnknownError");
      }
    }

    if (isBatch) {
      if (!parsedChapters) {
        return new Response(
          JSON.stringify({ error: formatSafeUpstreamError(lastStatus, lang, timedOut && !lastStatus) }),
          {
            status: lastStatus && lastStatus >= 400 && lastStatus < 500 ? lastStatus : timedOut ? 504 : 502,
            headers: corsHeaders,
          }
        );
      }
      return new Response(JSON.stringify({ chapters: parsedChapters, model: usedModel }), {
        headers: corsHeaders,
      });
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
