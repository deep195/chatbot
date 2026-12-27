"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, Loader2, Repeat2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ByokPanel } from "@/components/chat/ByokPanel";
import { ChatInput } from "@/components/chat/ChatInput";
import { RateLimitBadge } from "@/components/chat/RateLimitBadge";
import { completeWithOpenRouterFromBrowser } from "@/lib/openrouter/browserClient";
import { DEFAULT_BYOK_MODEL } from "@/lib/openrouter/models";
import { getPersona } from "@/lib/rag/personas";
import { cn } from "@/lib/utils";
import type { DemoEvalData } from "@/lib/demo/evalResults";
import type {
  ChatApiResponse,
  ChatMessage,
  Citation,
  PersonaId,
  PipelineTrace,
} from "@/types/domain";
import { AccessCard } from "./AccessCard";
import { EvalSetPanel } from "./EvalSetPanel";
import { PERSONA_ICONS } from "./personaIcons";
import { PersonaPicker } from "./PersonaPicker";
import { TraceSteps } from "./TraceSteps";

const SESSION_KEY_STORAGE = "byok:apiKey";
const SESSION_MODEL_STORAGE = "byok:model";

const WELCOME: Record<PersonaId, string> = {
  child:
    "Hi! I know the story of Millbrook Falls and the kids and grown-ups who live there. What do you want to know?",
  adult:
    'Hello. Ask me anything about "The Weight of Bridges," a short story set in Millbrook Falls.',
  doctor:
    'Hello, Doctor. Ask me about "The Weight of Bridges". I\'ll go deeper on the medical and addiction storyline.',
  engineer:
    'Hello. Ask me about "The Weight of Bridges". I\'ll go deeper on the bridge inspection.',
  finance:
    'Hello. Ask me about "The Weight of Bridges". I\'ll go deeper on where the town\'s money went.',
};

interface Turn {
  role: "user" | "assistant";
  content: string;
  persona: PersonaId;
  citations?: Citation[];
  trace?: PipelineTrace;
}

function welcome(persona: PersonaId): Turn {
  return { role: "assistant", content: WELCOME[persona], persona };
}

export function DemoShell({ evalData }: { evalData: DemoEvalData | null }) {
  const [personaId, setPersonaId] = useState<PersonaId>("adult");
  const [turns, setTurns] = useState<Turn[]>([welcome("adult")]);
  const [loading, setLoading] = useState(false);
  const [lastQuestion, setLastQuestion] = useState<string | null>(null);
  const [replayOffer, setReplayOffer] = useState<string | null>(null);
  const [rateLimitRemaining, setRateLimitRemaining] = useState<number | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(DEFAULT_BYOK_MODEL);
  const scrollRef = useRef<HTMLDivElement>(null);

  const persona = getPersona(personaId);
  const useOwnKey = apiKey.trim().length > 0;

  useEffect(() => {
    try {
      const storedKey = sessionStorage.getItem(SESSION_KEY_STORAGE);
      const storedModel = sessionStorage.getItem(SESSION_MODEL_STORAGE);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (storedKey) setApiKey(storedKey);
      if (storedModel) setModel(storedModel);
    } catch {
      // sessionStorage unavailable; defaults still work
    }
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [turns, loading]);

  function switchPersona(next: PersonaId) {
    if (next === personaId) return;
    setPersonaId(next);
    setTurns([welcome(next)]);
    setReplayOffer(lastQuestion);
  }

  function reset() {
    setTurns([welcome(personaId)]);
    setReplayOffer(null);
  }

  function saveKey(nextKey: string, nextModel: string) {
    setApiKey(nextKey);
    setModel(nextModel);
    try {
      sessionStorage.setItem(SESSION_KEY_STORAGE, nextKey);
      sessionStorage.setItem(SESSION_MODEL_STORAGE, nextModel);
    } catch {}
  }

  function clearKey() {
    setApiKey("");
    try {
      sessionStorage.removeItem(SESSION_KEY_STORAGE);
      sessionStorage.removeItem(SESSION_MODEL_STORAGE);
    } catch {}
  }

  async function send(question: string) {
    if (loading) return;
    const asked = personaId;
    setReplayOffer(null);
    setLastQuestion(question);
    const history: ChatMessage[] = turns
      .filter((t) => t.persona === asked)
      .map((t) => ({ role: t.role, content: t.content }));
    setTurns((prev) => [...prev, { role: "user", content: question, persona: asked }]);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, persona: asked, history, useOwnKey }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setTurns((prev) => [
          ...prev,
          {
            role: "assistant",
            content: body.error ?? "Something went wrong. Please try again.",
            persona: asked,
          },
        ]);
        return;
      }
      const data: ChatApiResponse = await res.json();
      let answer = data.answer ?? "";
      if (data.mode === "byok") {
        answer = await completeWithOpenRouterFromBrowser({
          apiKey,
          model,
          messages: data.messages ?? [],
        });
      } else {
        setRateLimitRemaining(data.rateLimitRemaining ?? null);
      }
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content: answer,
          persona: asked,
          citations: data.citations,
          trace: data.trace,
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Something went wrong reaching the model. Check your key and model, or clear it to use the free default.",
          persona: asked,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const lastAssistantIndex = turns.findLastIndex((t) => t.role === "assistant" && t.trace);
  const PersonaIcon = PERSONA_ICONS[personaId];

  return (
    <div className="grid flex-1 gap-5 lg:grid-cols-[270px_minmax(0,1fr)_320px]">
      {/* 1 — who's asking */}
      <aside className="flex min-w-0 flex-col gap-6 rounded-2xl border bg-card/60 p-4 lg:h-[calc(100vh-190px)] lg:overflow-y-auto">
        <div>
          <StepLabel n={1} text="Who's asking?" />
          <PersonaPicker value={personaId} onChange={switchPersona} disabled={loading} />
        </div>
        <AccessCard persona={persona} />
      </aside>

      {/* 2 — ask */}
      <section className="flex min-h-[620px] flex-col overflow-hidden rounded-2xl border bg-card shadow-sm lg:h-[calc(100vh-190px)]">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
          <div className="flex items-center gap-2">
            <StepLabel n={2} text="Ask a question" inline />
            <span
              key={personaId}
              className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium animate-in fade-in zoom-in-95"
            >
              <PersonaIcon className="size-3" /> as {persona.label}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <RateLimitBadge remaining={rateLimitRemaining} usingOwnKey={useOwnKey} />
            <ByokPanel
              apiKey={apiKey}
              model={model}
              useOwnKey={useOwnKey}
              onSave={saveKey}
              onClear={clearKey}
            />
            <Button variant="ghost" size="icon" onClick={reset} aria-label="Start over">
              <RotateCcw className="size-4" />
            </Button>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-5">
          <div className="flex flex-col gap-4">
            {turns.map((t, i) => (
              <div
                key={`${t.persona}-${i}`}
                className={cn(
                  "flex flex-col animate-in fade-in slide-in-from-bottom-1 duration-300",
                  t.role === "user" ? "items-end" : "items-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                    t.role === "user"
                      ? "rounded-br-sm bg-foreground text-background"
                      : "rounded-bl-sm bg-muted/60",
                  )}
                >
                  {t.content}
                  {t.citations && t.citations.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[...new Set(t.citations.map((c) => c.chapter))].map((ch) => (
                        <span
                          key={ch}
                          className="inline-flex items-center gap-1 rounded-full border bg-background/70 px-2 py-0.5 text-[11px] text-muted-foreground"
                        >
                          <BookOpen className="size-3" /> Chapter {ch}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {t.trace && (
                  <TraceSteps
                    trace={t.trace}
                    persona={getPersona(t.persona)}
                    defaultOpen={i === lastAssistantIndex}
                  />
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> Checking the rules…
              </div>
            )}
          </div>
        </div>

        {replayOffer && !loading && (
          <div className="border-t bg-muted/30 px-4 py-2 animate-in fade-in slide-in-from-bottom-1">
            <button
              type="button"
              onClick={() => send(replayOffer)}
              className="inline-flex max-w-full items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs font-medium shadow-sm transition-colors hover:bg-muted"
            >
              <Repeat2 className="size-3.5 shrink-0" />
              <span className="truncate">
                Ask “{replayOffer}” again as {persona.label}
              </span>
            </button>
          </div>
        )}

        <ChatInput onSend={send} disabled={loading} />
        <p className="border-t px-4 py-1.5 text-[11px] text-muted-foreground">
          Personas are a demo switch, not a real age or identity check.
        </p>
      </section>

      {/* 3 — the tests */}
      <aside className="min-w-0 rounded-2xl border bg-card/60 p-4 lg:h-[calc(100vh-190px)] lg:overflow-hidden">
        <StepLabel n={3} text="How it's tested" />
        <div className="h-[calc(100%-2rem)]">
          <EvalSetPanel
            persona={persona}
            evalData={evalData}
            onTry={send}
            disabled={loading}
          />
        </div>
      </aside>
    </div>
  );
}

function StepLabel({ n, text, inline }: { n: number; text: string; inline?: boolean }) {
  return (
    <p className={cn("flex items-center gap-2 text-sm font-medium", !inline && "mb-3")}>
      <span className="flex size-5 items-center justify-center rounded-full bg-foreground text-[11px] font-semibold text-background">
        {n}
      </span>
      {text}
    </p>
  );
}
