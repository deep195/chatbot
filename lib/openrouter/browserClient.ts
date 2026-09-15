import type { ChatMessage } from "@/types/domain";
import { OPENROUTER_CHAT_COMPLETIONS_URL } from "./models";

/**
 * BYOK path only: called directly from the browser with the visitor's own
 * OpenRouter key. Deliberately never imported by any server file — the
 * server-side chat route never sees this key.
 */
export async function completeWithOpenRouterFromBrowser(params: {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
}): Promise<string> {
  const res = await fetch(OPENROUTER_CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: params.model,
      messages: params.messages,
      temperature: 0.4,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`OpenRouter error ${res.status}: ${text}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new Error("OpenRouter response had no message content");
  }
  return content;
}
