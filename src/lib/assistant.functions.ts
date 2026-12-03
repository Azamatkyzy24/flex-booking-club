// Server function the chat window calls. It runs on the server only, so the API key never reaches the browser.
// Only signed-in members can call it (same login check as the other server functions), and it returns null
// whenever the AI is unavailable so the chat can fall back to its built-in matching.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseAssistantInput, type AssistantReply } from "./assistant";
import { runAssistant } from "./assistant.ai";

export const askAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((raw: unknown) => parseAssistantInput(raw))
  .handler(async ({ data, context }): Promise<AssistantReply | null> =>
    runAssistant(data, {
      apiKey: process.env["GEMINI_API_KEY"],
      model: process.env["GEMINI_MODEL"],
      baseUrl: process.env["GEMINI_BASE_URL"],
      fetchImpl: fetch,
      userId: context.userId,
    }));