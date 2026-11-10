import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateText, Output } from "ai";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const inputSchema = z.object({
  country: z.string().min(1),
  topic: z.enum(["geopolitics", "economy", "rights"]).default("geopolitics"),
});

type Category = "Geopolitics" | "Economy" | "Human Rights";

// Tolerant schema: required title only; everything else optional + normalized.
const newsItemSchema = z.object({
  title: z.string().min(1),
  source: z.string().optional().default("—"),
  date: z.string().optional().default(""),
  snippet: z.string().optional().default(""),
  category: z.string().optional().default("Geopolitics"),
});

const newsSchema = z.object({
  items: z.array(newsItemSchema).max(8),
});

export type NewsResponse = {
  items: Array<{
    title: string;
    source: string;
    date: string;
    snippet: string;
    category: Category;
  }>;
  error?: string;
};

const TOPIC_LABEL: Record<string, string> = {
  geopolitics: "geopolitics, international relations, security, diplomacy, conflicts",
  economy: "economy, finance, trade, markets, macroeconomic indicators",
  rights: "human rights, press freedom, democracy, protests, repression",
};

function normalizeCategory(raw: string): Category {
  const v = raw.toLowerCase();
  if (/(econ|financ|market|trade|gdp|inflat)/.test(v)) return "Economy";
  if (/(right|democra|press|protest|freedom|repress|civil)/.test(v)) return "Human Rights";
  return "Geopolitics";
}

function buildPrompt(country: string, topic: keyof typeof TOPIC_LABEL) {
  return `You are a geopolitical analyst. List 4-5 recent and relevant news items about "${country}" focused on ${TOPIC_LABEL[topic]}.

Return a JSON object with key "items" (array of 4 to 5 entries). Each entry MUST have:
- "title": concise English title (max 100 chars)
- "source": a real outlet (Reuters, Bloomberg, AP, Al Jazeera, Le Monde, Financial Times, ...)
- "date": approximate date "DD MMM YYYY" in English (e.g. "14 Mar 2025")
- "snippet": one or two summary sentences in English (max 200 chars)
- "category": EXACTLY one of "Geopolitics", "Economy", "Human Rights"

Prefer events from the last 6 months. Be factual and neutral.`;
}

function normalizeItems(items: z.infer<typeof newsItemSchema>[]): NewsResponse["items"] {
  return items
    .filter((it) => it.title.trim().length > 0)
    .slice(0, 6)
    .map((it) => ({
      title: it.title.trim(),
      source: (it.source || "—").trim(),
      date: (it.date || "").trim(),
      snippet: (it.snippet || "").trim(),
      category: normalizeCategory(it.category || ""),
    }));
}

function extractJsonObject(text: string): unknown | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

export const fetchNews = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }): Promise<NewsResponse> => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) {
      return { items: [], error: "LOVABLE_API_KEY not configured." };
    }

    const gateway = createLovableAiGatewayProvider(apiKey);
    const model = gateway("google/gemini-3-flash-preview");
    const prompt = buildPrompt(data.country, data.topic);

    // Attempt 1: structured output via AI SDK
    try {
      const { experimental_output } = await generateText({
        model,
        prompt,
        experimental_output: Output.object({ schema: newsSchema }),
      });
      const items = normalizeItems(experimental_output.items);
      if (items.length > 0) return { items };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      console.warn("[news] structured output failed, falling back:", message);
      if (/429|rate.?limit/i.test(message)) {
        return { items: [], error: "Rate limit reached. Try again in a few minutes." };
      }
      if (/402|credit/i.test(message)) {
        return { items: [], error: "AI credits exhausted. Add credits in the workspace." };
      }
    }

    // Attempt 2: free-form JSON with defensive parsing
    try {
      const { text } = await generateText({
        model,
        prompt: prompt + '\n\nRespond with raw JSON only. No prose, no markdown fences.',
      });
      const parsed = extractJsonObject(text);
      const safe = newsSchema.safeParse(parsed);
      if (safe.success) {
        const items = normalizeItems(safe.data.items);
        if (items.length > 0) return { items };
      } else {
        console.error("[news] fallback parse failed:", safe.error.message, "raw:", text.slice(0, 300));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error("[news] fallback gateway error:", message);
    }

    return { items: [], error: "Unable to generate news right now." };
  });
