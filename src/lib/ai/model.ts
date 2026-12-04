import { ChatGoogle } from "@langchain/google";
import type { BaseMessage } from "@langchain/core/messages";

export const AI_MODEL = process.env.GEMINI_MODEL ?? "gemini-3.6-flash";

export function aiEnabled(): boolean {
  return !!process.env.GEMINI_API_KEY;
}

export type Effort = "low" | "medium" | "high";

export function chatModel(opts: { effort?: Effort; maxTokens?: number } = {}) {
  return new ChatGoogle({
    model: AI_MODEL,
    apiKey: process.env.GEMINI_API_KEY,
    maxOutputTokens: opts.maxTokens ?? 4096,
    reasoningEffort: opts.effort ?? "medium",
  });
}

export function isRefusal(msg: BaseMessage): boolean {
  const meta = (msg as { response_metadata?: { stop_reason?: string; finishReason?: string; finish_reason?: string } }).response_metadata;
  return [meta?.stop_reason, meta?.finishReason, meta?.finish_reason].some((reason) => reason === "refusal" || reason === "SAFETY" || reason === "BLOCKLIST");
}

export function friendlyAIError(error: unknown): string {
  const value = error as { message?: unknown; status?: unknown; statusCode?: unknown; code?: unknown };
  const message = typeof value?.message === "string" ? value.message : String(error ?? "");
  const status = Number(value?.status ?? value?.statusCode);
  const code = String(value?.code ?? "");
  const details = `${message} ${code}`.toLowerCase();

  if (/api.?key|unauthenticated|permission_denied|invalid.?credential/.test(details) || status === 401 || status === 403) {
    return "Quickoo AI couldn’t authenticate with Gemini. Check the server-side GEMINI_API_KEY in .env.local.";
  }
  if (/quota|rate.?limit|resource_exhausted|too many requests/.test(details) || status === 429) {
    return "Quickoo AI is temporarily at its Gemini usage limit. Please wait a little and try again.";
  }
  if (/model.*(not found|unsupported|unavailable|not supported)|unsupported.*model/.test(details) || status === 404) {
    return `The configured Gemini model (${AI_MODEL}) isn’t available for this API key. Set GEMINI_MODEL to a supported model and try again.`;
  }
  if (/fetch failed|network|econn|enotfound|socket|timed? ?out|connection/.test(details)) {
    return "Quickoo AI couldn’t reach Gemini just now. Check your connection and try again.";
  }
  if (/empty response|no content found/.test(details)) {
    return "Gemini returned an empty response. Please try asking in a different way.";
  }
  return "Quickoo AI ran into a problem. Please try again in a moment.";
}

export function textOf(msg: BaseMessage): string {
  if (typeof msg.content === "string") return msg.content;
  return msg.content
    .map((b) => (typeof b === "object" && b && "type" in b && b.type === "text" && "text" in b ? String(b.text) : ""))
    .join("")
    .trim();
}
