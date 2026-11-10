import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateText, Output } from "ai";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const shareItem = z.object({ name: z.string(), share: z.number() });

const estimateSchema = z.object({
  // Economy
  gdp: z.number().nullable().optional(),
  gdpPerCapita: z.number().nullable().optional(),
  gdpGrowth: z.number().nullable().optional(),
  inflation: z.number().nullable().optional(),
  unemployment: z.number().nullable().optional(),
  gini: z.number().nullable().optional(),
  govDebtPctGdp: z.number().nullable().optional(),
  gdpPerCapitaPPP: z.number().nullable().optional(),
  // Trade totals
  exports: z.number().nullable().optional(),
  imports: z.number().nullable().optional(),
  tradePctGdp: z.number().nullable().optional(),
  // Trade detail
  topExports: z.array(shareItem).optional(),
  topImports: z.array(shareItem).optional(),
  exportPartners: z.array(shareItem).optional(),
  importPartners: z.array(shareItem).optional(),
  // Rights
  freedomScore: z.number().nullable().optional(),
  pressFreedom: z.number().nullable().optional(),
  democracyIndex: z.number().nullable().optional(),
  genderGap: z.number().nullable().optional(),
  rightsCategory: z.enum(["Free", "Partly Free", "Not Free"]).nullable().optional(),
});

export type CountryEstimates = z.infer<typeof estimateSchema>;

const inputSchema = z.object({
  country: z.string().min(1),
  iso3: z.string().min(2),
  missing: z.array(z.string()).min(1),
});

export type EstimatesResponse = {
  estimates: CountryEstimates;
  error?: string;
};

const FIELD_HINTS: Record<string, string> = {
  gdp: "Gross Domestic Product, current USD",
  gdpPerCapita: "GDP per capita, current USD",
  gdpGrowth: "Annual GDP growth rate, %",
  inflation: "Annual consumer price inflation, %",
  unemployment: "Unemployment rate, % of total labor force",
  gini: "Gini index (0-100, higher = more inequality)",
  govDebtPctGdp: "General government gross debt as % of GDP",
  gdpPerCapitaPPP: "GDP per capita at PPP, current international USD",
  exports: "Total exports of goods and services, current USD",
  imports: "Total imports of goods and services, current USD",
  tradePctGdp: "(exports + imports) as % of GDP",
  topExports: "Top 5 exported product categories with % share of total exports, names in English",
  topImports: "Top 5 imported product categories with % share of total imports, names in English",
  exportPartners: "Top 5 export partner countries with % share, English country names",
  importPartners: "Top 5 import partner countries with % share, English country names",
  freedomScore: "Freedom House Global Freedom Score (0-100, higher = more free)",
  pressFreedom: "RSF World Press Freedom Index (0-100, higher = more free press)",
  democracyIndex: "EIU Democracy Index (0-10)",
  genderGap: "WEF Global Gender Gap (0-1, higher = more equal)",
  rightsCategory: "Freedom House classification: Free, Partly Free or Not Free",
};

export const fetchCountryEstimates = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }): Promise<EstimatesResponse> => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) {
      return { estimates: {}, error: "LOVABLE_API_KEY not configured." };
    }

    const requested = data.missing.filter((m) => m in FIELD_HINTS);
    if (requested.length === 0) return { estimates: {} };

    const fieldList = requested.map((f) => `- ${f}: ${FIELD_HINTS[f]}`).join("\n");

    const prompt = `You are a factual data analyst. Provide best-effort numeric estimates for "${data.country}" (${data.iso3}) using the latest commonly available year (around 2022-2023). Return ONLY the fields requested below, leave others undefined. Be neutral and use public sources (World Bank, OEC, Freedom House, RSF, EIU, WEF) as reference. Do not fabricate precise figures: round sensibly. For arrays return exactly 5 items, shares in % summing roughly to a plausible total, names in English.

Fields requested:
${fieldList}`;

    try {
      const gateway = createLovableAiGatewayProvider(apiKey);
      const model = gateway("google/gemini-3-flash-preview");

      const { experimental_output } = await generateText({
        model,
        prompt,
        experimental_output: Output.object({ schema: estimateSchema }),
      });

      return { estimates: experimental_output };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error("[estimates] gateway error:", message);
      if (/429|rate.?limit/i.test(message)) {
        return { estimates: {}, error: "Rate limit reached. Try again in a few minutes." };
      }
      if (/402|credit/i.test(message)) {
        return { estimates: {}, error: "AI credits exhausted. Add credits in the workspace." };
      }
      return { estimates: {}, error: "Unable to generate estimates right now." };
    }
  });
