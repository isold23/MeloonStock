interface BatchStepInput {
  id: number;
  title: string;
  prompt: string;
}

export default async function handler(req: any, res: any) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });

  try {
    const { prompt, steps, depth = "standard", lang = "zh" } = req.body || {};
    const isBatch = Array.isArray(steps) && steps.length > 0;
    if (!isBatch && !prompt) {
      return res.status(400).json({ error: "Prompt or steps is required" });
    }

    const apiKey = (process.env.GEMINI_API_KEY || "").replace(/[\r\n\s]+/g, "");
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      return res.status(400).json({ error: "GEMINI_API_KEY is not configured." });
    }

    const isEn = lang === "en";
    const thinkingLevel = depth === "institutional" ? "MEDIUM" : "LOW";
    const depthInstruction = isEn
      ? depth === "concise"
        ? "Write a crisp investment memo under 300 words per section."
        : depth === "institutional"
        ? "Write an institutional buy-side deep-dive with unit economics and Markdown tables."
        : "Write a well-structured buy-side equity research section."
      : depth === "concise"
      ? "请采用精炼高密度的投研备忘录风格，每节控制在 300-450 字以内。"
      : depth === "institutional"
      ? "请采用机构买方深度研究报告风格，包含单位经济模型与 Markdown 对比表格。"
      : "请采用结构清晰的买方投研分析风格。";

    const systemText = isEn
      ? `You are a senior buy-side equity research analyst. Respond strictly in English. ${depthInstruction}`
      : `你是一位资深买方股票分析师。请严格使用简体中文。${depthInstruction}`;

    const requestPrompt = isBatch
      ? isEn
        ? `Analyze each of the following ${steps.length} dimensions thoroughly and independently. Return strict JSON containing a "chapters" array with one item per requested dimension id, where "content" is rich Markdown (do not repeat the main chapter title at the top of content):\n\n${(steps as BatchStepInput[])
            .map((s) => `### Dimension ${s.id}: ${s.title}\n${s.prompt}`)
            .join("\n\n")}`
        : `请严格按以下 ${steps.length} 个投研维度逐一深入分析，并返回规范 JSON（包含 chapters 数组，每个元素对应请求的 id，content 为完整的 Markdown 正文分析，正文中无需重复章节大标题）：\n\n${(steps as BatchStepInput[])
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

    const candidateModels = [process.env.GEMINI_MODEL, "gemini-4-hydrogen", "gemini-3.1-flash-lite"].filter(Boolean);
    let generatedText = "";
    let parsedChapters: Array<{ id: number; content: string }> | null = null;
    let usedModel = "";
    let lastStatus = 500;
    let lastError: any = null;

    for (const model of candidateModels) {
      try {
        const fetchRes = await fetch(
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
          }
        );
        if (!fetchRes.ok) {
          lastStatus = fetchRes.status;
          throw new Error(await fetchRes.text());
        }
        const data: any = await fetchRes.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) continue;

        if (isBatch) {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed?.chapters) && parsed.chapters.length > 0) {
            parsedChapters = parsed.chapters;
            usedModel = model as string;
            break;
          }
        } else {
          generatedText = text;
          usedModel = model as string;
          break;
        }
      } catch (err: any) {
        lastError = err;
      }
    }

    if (isBatch) {
      if (!parsedChapters) {
        return res.status(lastStatus).json({ error: lastError?.message || "Failed to generate content" });
      }
      return res.status(200).json({ chapters: parsedChapters, model: usedModel });
    }

    if (!generatedText) {
      return res.status(lastStatus).json({ error: lastError?.message || "Failed to generate content" });
    }
    return res.status(200).json({ text: generatedText, model: usedModel });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || "AI service error" });
  }
}
