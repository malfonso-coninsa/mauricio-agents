# Gemini inside the app: the three conditions in code

Rule recap: (1) the model **writes about figures the code calculated**, (2) its answer is
**validated with Zod**, (3) **no personal data in the prompt**. Plus: handle 429.

```ts filename="lib/ai/profile-summary.ts" title="the three AI conditions"
import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { logger } from "@/lib/logger";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const summarySchema = z.object({
  headline: z.string().max(120),
  bullets: z.array(z.string().max(200)).max(5),
});
export type SegmentSummary = z.infer<typeof summarySchema>;

/**
 * Writes a Spanish summary of a customer segment from pre-computed aggregates.
 *
 * @param stats - Aggregates calculated by our code (counts, averages). No personal data.
 * @returns The validated summary, or null when Gemini is unavailable.
 */
export async function summarizeSegment(stats: {
  segment: string;
  customers: number;
  avgContractMonths: number;
}): Promise<SegmentSummary | null> {
  // Condition 1 + 3: only numbers we computed, only aggregates.
  const prompt = `Redacta un resumen en español (Colombia), cercano y optimista,
de este segmento. Usa SOLO estas cifras, no inventes otras: ${JSON.stringify(stats)}`;
  try {
    const result = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });
    // Condition 2: untrusted input until Zod says otherwise.
    const parsed = summarySchema.safeParse(JSON.parse(result.text ?? "{}"));
    if (!parsed.success) {
      logger.warn("gemini.summary.invalid_shape");
      return null;
    }
    return parsed.data;
  } catch (error) {
    const status = (error as { status?: number }).status;
    logger.warn("gemini.summary.failed", { status }); // 429 = quota exceeded
    return null; // the UI shows the numbers without the AI text
  }
}
```

Teaching points:
- **Why the code computes the numbers:** language models can produce plausible but false
  figures ("hallucinations"). If the code computes them, they are auditable.
- **Why Zod on the output:** the model may return malformed JSON or extra fields.
- **Degrade gracefully:** the feature still works without the AI text.
- **Tests:** mock `@google/genai`; cover valid JSON, invalid JSON, extra fields, 429.
- Never put names, ID numbers, emails or addresses in `stats`.
