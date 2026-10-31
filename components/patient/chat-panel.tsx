"use client";

import { CalendarPlus, SendHorizonal, Sparkles } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Message = {
  id: string;
  role: string;
  content: string;
  urgency: string | null;
};

export function ChatPanel({ initialMessages }: { initialMessages: Message[] }) {
  const [messages, setMessages] = React.useState<Message[]>(initialMessages);
  const [input, setInput] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [urgent, setUrgent] = React.useState(
    initialMessages.some((message) => message.urgency === "urgent"),
  );
  const bottomRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;

    setSending(true);
    setInput("");
    setMessages((previous) => [
      ...previous,
      { id: `local-${Date.now()}`, role: "user", content: text, urgency: null },
    ]);

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text }),
    });
    setSending(false);

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      toast.error(body?.error ?? "Failed to send message");
      return;
    }

    const body = await response.json();
    setMessages((previous) => [
      ...previous,
      {
        id: body.messageId ?? `assistant-${Date.now()}`,
        role: "assistant",
        content: body.reply,
        urgency: body.urgency,
      },
    ]);
    if (body.urgency === "urgent") setUrgent(true);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-2xl glass-panel-strong">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 py-16 text-center">
            <Sparkles className="size-6 text-primary" />
            <p className="font-medium">How are you feeling today?</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Describe what you&apos;re experiencing in your own words — there
              are no wrong answers.
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex",
                message.role === "user" ? "justify-end" : "justify-start",
              )}
            >
              <div
                className={cn(
                  "max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm",
                  message.role === "user"
                    ? "rounded-br-md gradient-primary text-primary-foreground shadow-md shadow-primary/20"
                    : "rounded-bl-md border border-border/60 bg-background/80 backdrop-blur-sm",
                )}
              >
                {message.content}
              </div>
            </div>
          ))
        )}
        {sending ? (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm border border-border bg-background px-4 py-2.5 text-sm text-muted-foreground">
              <span className="animate-pulse">Thinking…</span>
            </div>
          </div>
        ) : null}
        <div ref={bottomRef} />
      </div>

      {urgent ? (
        <div className="border-t border-border bg-destructive/5 px-4 py-3">
          <p className="mb-2 text-sm font-medium">
            Based on what you shared, please consider talking to a professional
            promptly.
          </p>
          <Button size="sm" variant="destructive">
            <Link href="/appointments" className="flex items-center gap-1.5">
              <CalendarPlus className="size-3.5" />
              Book an appointment now
            </Link>
          </Button>
        </div>
      ) : null}

      <div className="flex items-end gap-2 border-t border-border p-3">
        <Textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type how you're feeling..."
          rows={2}
          className="resize-none"
        />
        <Button
          size="icon"
          onClick={() => void send()}
          disabled={sending || input.trim().length === 0}
          aria-label="Send message"
        >
          <SendHorizonal />
        </Button>
      </div>
    </div>
  );
}
