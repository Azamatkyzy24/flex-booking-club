// The AI brain's server side: calls Google's Gemini API with the member's chat and the list of real classes,
// then checks the answer (assistant.ts → parseAiResult) so only real class ids can come back.
// No React, no process.env in here: the key, model and fetch are passed in, which keeps it easy to test.
import { AI_TOOL, buildAiMessages, buildSystemPrompt, parseAiResult, type AssistantReply, type Candidate, type ChatMsg } from "./assistant";

export interface AiDeps {
  apiKey: string | undefined;
  model?: string | undefined;
  baseUrl?: string | undefined;
  fetchImpl: typeof fetch;
  userId: string;
  now?: number;
}

// "gemini-flash-lite-latest" always points at Google's current small, fast model. Set GEMINI_MODEL to pin another one.
export const DEFAULT_MODEL = "gemini-flash-lite-latest";
const DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com";
const TIMEOUT_MS = 15_000;
const LIMIT = 20;               // messages per member ...
const WINDOW_MS = 10 * 60_000;  // ... per 10 minutes (the free tier has its own limits, this stops one member using them all)
const hits = new Map<string, number[]>();

/** Simple per-member rate limit, kept in memory (resets when the server restarts). */
export function allowRequest(userId: string, now: number): boolean {
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) { hits.set(userId, recent); return false; }
  recent.push(now);
  hits.set(userId, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return true;
}
export const resetRateLimit = () => hits.clear();

interface GeminiPart { text?: string; functionCall?: { name?: string; args?: unknown } }

/** Returns the AI's reply, or null when it should not / could not answer (no key, too many requests, error).
 *  The chat window then uses the basic brain instead, so the member never sees an error. */
export async function runAssistant(input: { messages: ChatMsg[]; candidates: Candidate[] }, deps: AiDeps): Promise<AssistantReply | null> {
  if (!deps.apiKey) return null;
  if (!allowRequest(deps.userId, deps.now ?? Date.now())) return null;
  const messages = buildAiMessages(input.messages);
  if (!messages.length) return null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const model = encodeURIComponent(deps.model || DEFAULT_MODEL);
    const url = `${(deps.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "")}/v1beta/models/${model}:generateContent`;
    const res = await deps.fetchImpl(url, {
      method: "POST",
      signal: ctl.signal,
      // The key goes in a header (not in the URL) so it never ends up in logs.
      headers: { "content-type": "application/json", "x-goog-api-key": deps.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt(input.candidates) }] },
        contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        tools: [{ functionDeclarations: [AI_TOOL] }],
        // Force the model to answer by calling our one function, so we always get structured data back.
        toolConfig: { functionCallingConfig: { mode: "ANY", allowedFunctionNames: [AI_TOOL.name] } },
        // Room for the model's own thinking as well as the answer; a too-small limit can cut the answer off.
        generationConfig: { maxOutputTokens: 1024, temperature: 0.4 },
      }),
    });
    if (!res.ok) {
      // Google explains what is wrong in the body (bad key, unknown model, quota ...). It never contains our key.
      let why = ""; try { why = ((await res.json()) as { error?: { message?: string } }).error?.message ?? ""; } catch { /* no body */ }
      console.error(`[assistant] AI request failed with status ${res.status}${why ? `: ${why.slice(0, 200)}` : ""}`);
      return null;
    }
    const json = (await res.json()) as { candidates?: { finishReason?: string; content?: { parts?: GeminiPart[] } }[]; promptFeedback?: { blockReason?: string } };
    const parts = json.candidates?.[0]?.content?.parts ?? [];
    const call = parts.find((p) => p.functionCall?.name === AI_TOOL.name)?.functionCall;
    const reply = parseAiResult(call?.args, input.candidates);
    if (!reply) console.error(`[assistant] AI gave no usable answer (finishReason: ${json.candidates?.[0]?.finishReason ?? "none"}, blocked: ${json.promptFeedback?.blockReason ?? "no"})`);
    return reply;
  } catch (err) {
    console.error("[assistant] AI request error:", (err as Error).name);
    return null;
  } finally {
    clearTimeout(timer);
  }
}