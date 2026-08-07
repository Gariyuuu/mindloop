import { embedMany, embed } from "ai";
import { createOpenAI } from "@ai-sdk/openai";

/**
 * Embeddings are a separate capability from chat/generation — Anthropic
 * doesn't offer an embeddings API, so this is intentionally gated on
 * OPENAI_API_KEY regardless of AI_PROVIDER. When it's absent, every caller
 * here returns null and the app falls back to keyword-based retrieval
 * (see retrieveRelevantTerms in the tutor chat route) rather than failing.
 */
export function embeddingsAvailable(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

function getEmbeddingModel() {
  if (!process.env.OPENAI_API_KEY) return null;
  const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return openai.textEmbeddingModel("text-embedding-3-small");
}

export async function embedTermTexts(texts: string[]): Promise<number[][] | null> {
  const model = getEmbeddingModel();
  if (!model || texts.length === 0) return null;
  try {
    const { embeddings } = await embedMany({ model, values: texts });
    return embeddings;
  } catch (err) {
    console.error("Embedding generation failed, falling back to keyword retrieval", err);
    return null;
  }
}

export async function embedQuery(text: string): Promise<number[] | null> {
  const model = getEmbeddingModel();
  if (!model) return null;
  try {
    const { embedding } = await embed({ model, value: text });
    return embedding;
  } catch (err) {
    console.error("Query embedding failed, falling back to keyword retrieval", err);
    return null;
  }
}
