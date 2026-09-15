import { cn } from "@/lib/utils";
import type { Citation } from "@/types/domain";
import { CitationList } from "./CitationList";

export interface DisplayMessage {
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  isRedirect?: boolean;
}

export function MessageBubble({ message }: { message: DisplayMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
          isUser
            ? "rounded-br-sm bg-primary text-primary-foreground"
            : "rounded-bl-sm border bg-card",
          message.isRedirect && "border-accent/60 bg-accent/10",
        )}
      >
        {message.content}
        {!isUser && message.citations && (
          <CitationList citations={message.citations} />
        )}
      </div>
    </div>
  );
}
