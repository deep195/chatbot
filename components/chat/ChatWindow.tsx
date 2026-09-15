"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { completeWithOpenRouterFromBrowser } from "@/lib/openrouter/browserClient";
import { DEFAULT_BYOK_MODEL } from "@/lib/openrouter/models";
import type { ChatApiResponse, ChatMessage, PersonaId } from "@/types/domain";
import { ByokPanel } from "./ByokPanel";
import { ChatInput } from "./ChatInput";
import { MessageBubble, type DisplayMessage } from "./MessageBubble";
import { PersonaDisclaimer } from "./PersonaDisclaimer";
import { PersonaToggle } from "./PersonaToggle";
import { RateLimitBadge } from "./RateLimitBadge";

const SESSION_KEY_STORAGE = "byok:apiKey";
const SESSION_MODEL_STORAGE = "byok:model";

const WELCOME: Record<PersonaId, string> = {
  child:
    "Hi! I know all about the story of Millbrook Falls and the kids and grown-ups who live there. What do you want to know?",
  adult:
    'Hello — I can answer questions about "The Weight of Bridges," a short story set in Millbrook Falls. What would you like to know?',
  doctor:
    'Hello, Doctor. I can walk you through "The Weight of Bridges," including its addiction/recovery subplot in more depth. What would you like to know?',
  engineer:
    'Hello. I can walk you through "The Weight of Bridges," including its structural-engineering subplot in more depth. What would you like to know?',
  finance:
    'Hello. I can walk you through "The Weight of Bridges," including its town-funds/embezzlement subplot in more depth. What would you like to know?',
};

export function ChatWindow() {
  const [persona, setPersona] = useState<PersonaId>("adult");
  const [messages, setMessages] = useState<DisplayMessage[]>([
    { role: "assistant", content: WELCOME.adult },
  ]);
  const [loading, setLoading] = useState(false);
  const [rateLimitRemaining, setRateLimitRemaining] = useState<number | null>(
    null,
  );
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(DEFAULT_BYOK_MODEL);
  const scrollAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Deliberately deferred to an effect (not a useState lazy initializer):
    // reading sessionStorage during the initial render would mismatch the
    // server-rendered HTML, since the server has no access to it.
    try {
      const storedKey = sessionStorage.getItem(SESSION_KEY_STORAGE);
      const storedModel = sessionStorage.getItem(SESSION_MODEL_STORAGE);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (storedKey) setApiKey(storedKey);
      if (storedModel) setModel(storedModel);
    } catch {
      // sessionStorage unavailable (private mode, blocked site data) — defaults still work
    }
  }, []);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const useOwnKey = apiKey.trim().length > 0;

  function handlePersonaChange(next: PersonaId) {
    setPersona(next);
    setMessages([{ role: "assistant", content: WELCOME[next] }]);
  }

  function handleSaveKey(nextKey: string, nextModel: string) {
    setApiKey(nextKey);
    setModel(nextModel);
    try {
      sessionStorage.setItem(SESSION_KEY_STORAGE, nextKey);
      sessionStorage.setItem(SESSION_MODEL_STORAGE, nextModel);
    } catch {
      // ignore
    }
  }

  function handleClearKey() {
    setApiKey("");
    try {
      sessionStorage.removeItem(SESSION_KEY_STORAGE);
      sessionStorage.removeItem(SESSION_MODEL_STORAGE);
    } catch {
      // ignore
    }
  }

  function handleReset() {
    setMessages([{ role: "assistant", content: WELCOME[persona] }]);
  }

  async function handleSend(userText: string) {
    setMessages((prev) => [...prev, { role: "user", content: userText }]);
    setLoading(true);

    const history: ChatMessage[] = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userText,
          persona,
          history,
          useOwnKey,
        }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: errBody.error ?? "Something went wrong. Please try again.",
          },
        ]);
        return;
      }

      const data: ChatApiResponse = await res.json();

      if (data.mode === "server") {
        setRateLimitRemaining(data.rateLimitRemaining ?? null);
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.answer ?? "",
            citations: data.citations,
            isRedirect: !data.isOnTopic,
          },
        ]);
      } else {
        const answer = await completeWithOpenRouterFromBrowser({
          apiKey,
          model,
          messages: data.messages ?? [],
        });
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: answer,
            citations: data.citations,
            isRedirect: !data.isOnTopic,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Something went wrong reaching the model. Check your API key/model, or clear it to use the free default.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border bg-card/40 shadow-sm">
      <div className="space-y-3 border-b bg-card/60 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PersonaToggle value={persona} onChange={handlePersonaChange} />
          <div className="flex items-center gap-2">
            <RateLimitBadge
              remaining={rateLimitRemaining}
              usingOwnKey={useOwnKey}
            />
            <ByokPanel
              apiKey={apiKey}
              model={model}
              useOwnKey={useOwnKey}
              onSave={handleSaveKey}
              onClear={handleClearKey}
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={handleReset}
              aria-label="Reset conversation"
            >
              <RotateCcw className="size-4" />
            </Button>
          </div>
        </div>
        <PersonaDisclaimer />
      </div>

      <ScrollArea className="flex-1 px-4 py-4">
        <div className="flex flex-col gap-3">
          {messages.map((m, i) => (
            <MessageBubble key={i} message={m} />
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> Thinking…
            </div>
          )}
          <div ref={scrollAnchorRef} />
        </div>
      </ScrollArea>

      <ChatInput onSend={handleSend} disabled={loading} />
    </div>
  );
}
