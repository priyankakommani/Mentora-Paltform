import { config } from "../config";

// Limits
export const LLM_MIN_LENGTH = 50;
export const LLM_MAX_LENGTH = 10_000;

export interface SummarizeResult {
  summary: string;
  model: string;
}

export const llmService = {
  async summarize(text: string): Promise<SummarizeResult> {
    const model = config.llmModel;
    const url = `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${config.geminiApiKey}`;

    const prompt = `You are a concise summarization assistant.
Summarize the following text in 3–6 bullet points. Each bullet should be clear and self-contained.
Output only the bullet points — no introduction, no closing remarks.

Text:
"""
${text}
"""`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(err);
    }

    const data = (await res.json()) as {
      candidates: Array<{ content: { parts: Array<{ text: string }> } }>;
    };

    const summary = data.candidates[0]?.content?.parts[0]?.text?.trim() ?? "";
    return { summary, model };
  },
};
