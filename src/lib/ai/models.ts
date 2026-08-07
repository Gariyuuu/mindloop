import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

export type AIProviderName = "anthropic" | "openai" | "gemini" | "custom" | "goat-ai";

function resolveProviderName(): AIProviderName {
  const configured = (process.env.AI_PROVIDER ?? "anthropic").toLowerCase();
  if (
    configured === "anthropic" ||
    configured === "openai" ||
    configured === "gemini" ||
    configured === "custom" ||
    configured === "goat-ai"
  ) {
    return configured;
  }
  return "anthropic";
}

/**
 * "Yuu no Sekai" (served behind our self-hosted OpenAI-compatible gateway)
 * defaults to a verbose Qwen3-style "thinking mode" that burns ~10x more
 * output tokens. The Vercel AI SDK's OpenAI-compatible provider options
 * schema doesn't expose a `reasoning` passthrough field, so there's no typed
 * way to set it via `providerOptions`. Instead we use the SDK's documented
 * `fetch` escape hatch (see `OpenAIProviderSettings.fetch` — "use it as a
 * middleware to intercept requests") to merge `{ reasoning: { enabled: false } }`
 * into the outgoing JSON body before it's sent.
 */
const disableGoatAiReasoning: typeof fetch = async (input, init) => {
  if (init?.body && typeof init.body === "string") {
    try {
      const body = JSON.parse(init.body);
      body.reasoning = { enabled: false };
      init = { ...init, body: JSON.stringify(body) };
    } catch {
      // Not a JSON body (or unexpected shape) — forward unmodified.
    }
  }
  return fetch(input, init);
};

/**
 * Central seam for swapping model providers. Every AI call in the app routes
 * through `getModel()` so switching providers is a one-line env var change.
 */
export function getModel(kind: "fast" | "smart" = "smart"): LanguageModel {
  const provider = resolveProviderName();

  switch (provider) {
    case "anthropic": {
      const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
      return anthropic(kind === "fast" ? "claude-haiku-4-5-20251001" : "claude-sonnet-5");
    }
    case "openai": {
      const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
      return openai(kind === "fast" ? "gpt-5-mini" : "gpt-5");
    }
    case "gemini": {
      // Uses the OpenAI-compatible Gemini endpoint so we don't need an extra SDK dependency.
      const gemini = createOpenAI({
        apiKey: process.env.GEMINI_API_KEY,
        baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
      });
      return gemini(kind === "fast" ? "gemini-2.5-flash" : "gemini-2.5-pro");
    }
    case "custom": {
      const custom = createOpenAI({
        apiKey: process.env.CUSTOM_AI_API_KEY,
        baseURL: process.env.CUSTOM_AI_BASE_URL,
      });
      return custom(process.env.CUSTOM_AI_MODEL ?? "default");
    }
    case "goat-ai": {
      // Self-hosted, OpenAI-compatible platform (Gariyuuu). It currently
      // exposes a single model, so both "fast" and "smart" tiers point at
      // the same underlying model id — kept as separate cases (rather than
      // collapsed) so a second model can be wired in per-tier later without
      // restructuring this switch.
      const goatAi = createOpenAI({
        apiKey: process.env.AI_PLATFORM_API_KEY,
        baseURL: process.env.AI_PLATFORM_BASE_URL ?? "https://api.gariyuuu.com/v1",
        fetch: disableGoatAiReasoning,
      });
      // `kind` is intentionally ignored — both tiers share the one model
      // this platform exposes today.
      // NB: `goatAi("Yuu no Sekai")` (the bare provider call) targets the
      // OpenAI Responses API (`/v1/responses`) by default in this SDK
      // version, which this platform doesn't implement (confirmed via a
      // live 404). `.chat(...)` targets Chat Completions (`/v1/chat/completions`),
      // which self-hosted OpenAI-compatible servers (vLLM, etc.) implement.
      return goatAi.chat("Yuu no Sekai");
    }
  }
}

export function currentProviderName(): AIProviderName {
  return resolveProviderName();
}
