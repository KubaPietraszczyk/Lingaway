"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import {
  AlertCircle,
  Lightbulb,
  Send,
  Sparkles,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { AppShell } from "./layout/AppShell";

interface Message {
  id: string;
  type: "user" | "ai" | "error";
  content: string;
  timestamp: Date;
  corrections?: string[] | null;
  suggestions?: string[] | null;
  encouragement?: string | null;
  difficulty_level?: string;
}

interface APIResponse {
  message: string;
  corrections?: string[] | null;
  suggestions?: string[] | null;
  difficulty_level: string;
  encouragement?: string | null;
}

const STARTER_PROMPTS = [
  "Jak zamówić kawę po angielsku?",
  "Popraw moje zdanie: I goed to store yesterday.",
  "Jak zapytać o drogę na dworzec?",
  "Przetłumacz i wyjaśnij: Could I have the bill, please?",
];

const ChatPage: React.FC = () => {
  const { user, isSignedIn, isLoaded } = useUser();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    setIsOnline(navigator.onLine);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn || !user?.id) {
      setHistoryLoading(false);
      return;
    }

    const loadHistory = async () => {
      try {
        const res = await fetch("/api/chat", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as {
            messages?: Array<{
              id: string;
              type: "user" | "ai";
              content: string;
              timestamp: string;
            }>;
          };
          if (Array.isArray(data.messages)) {
            setMessages(
              data.messages.map((m) => ({
                id: m.id,
                type: m.type,
                content: m.content,
                timestamp: new Date(m.timestamp),
              }))
            );
          }
        }
      } catch (err) {
        console.error("Failed to load chat history:", err);
      } finally {
        setHistoryLoading(false);
      }
    };

    loadHistory();
  }, [isLoaded, isSignedIn, user?.id]);

  const handleClearChat = async () => {
    setMessages([]);
    try {
      await fetch("/api/chat", { method: "DELETE" });
    } catch (err) {
      console.error("Failed to clear chat history:", err);
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? inputValue).trim();
    if (!text || isLoading || !isOnline || !isSignedIn) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    if (overrideText === undefined) {
      setInputValue("");
    }
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, context: "general" }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to send message");
      }

      const data: APIResponse = await response.json();
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          type: "ai",
          content: data.message,
          timestamp: new Date(),
          corrections: data.corrections,
          suggestions: data.suggestions,
          encouragement: data.encouragement,
          difficulty_level: data.difficulty_level,
        },
      ]);
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          type: "error",
          content: `Wystąpił błąd podczas wysyłania wiadomości: ${
            error instanceof Error ? error.message : "Nieznany błąd"
          }. Spróbuj ponownie.`,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) {
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const headerActions = (
    <div className="flex items-center gap-2">
      {isSignedIn && (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
            isOnline
              ? "bg-primary-container text-on-primary-container"
              : "bg-error-container text-on-error-container"
          }`}
        >
          {isOnline ? (
            <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{isOnline ? "Online" : "Offline"}</span>
        </span>
      )}
      {!historyLoading && messages.length > 0 && (
        <button
          type="button"
          onClick={handleClearChat}
          aria-label="Nowa rozmowa (wyczyść historię)"
          title="Nowa rozmowa"
          className="m3-state-layer p-2 rounded-full text-on-surface-variant cursor-pointer"
        >
          <Trash2 className="w-5 h-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );

  return (
    <AppShell
      title="AI Tutor"
      subtitle="Ćwicz konwersacje z AI"
      actions={headerActions}
      fullBleedMain
    >
      {!isLoaded ? (
        <div className="flex-1 flex items-center justify-center p-10 text-on-surface-variant gap-3">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-sm">Ładowanie czatu...</span>
        </div>
      ) : !isSignedIn ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-sm w-full rounded-3xl bg-surface-container-low border border-outline-variant/40 p-8 text-center">
            <h2 className="text-xl font-medium text-on-surface mb-2">
              Zaloguj się
            </h2>
            <p className="text-sm text-on-surface-variant mb-6">
              Aby rozmawiać z asystentem AI, musisz się zalogować.
            </p>
            <Link
              href="/sign-in"
              className="m3-state-layer inline-flex items-center justify-center w-full min-h-10 px-6 rounded-full bg-primary text-on-primary text-sm font-medium shadow-sm"
            >
              Przejdź do logowania
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-[calc(100dvh-9rem)] md:min-h-[calc(100dvh-4rem)]">
          {/* Messages area */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center gap-6 py-8">
                <div className="w-16 h-16 rounded-3xl bg-primary-container text-on-primary-container flex items-center justify-center">
                  <Sparkles className="w-8 h-8" aria-hidden="true" />
                </div>
                <div className="max-w-md">
                  <h2 className="text-xl font-medium text-on-surface">
                    Cześć! O czym chcesz porozmawiać?
                  </h2>
                  <p className="text-sm text-on-surface-variant mt-1">
                    Napisz dowolne zdanie — poprawię błędy, wytłumaczę gramatykę
                    i podpowiem naturalne zwroty.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="m3-state-layer px-4 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/50 text-xs sm:text-sm text-on-surface font-medium transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                if (msg.type === "user") {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[82%] sm:max-w-[70%] rounded-2xl rounded-br-sm bg-primary text-on-primary px-4 py-3 text-sm leading-6 shadow-xs">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                if (msg.type === "error") {
                  return (
                    <div key={msg.id} className="flex justify-center">
                      <div
                        role="alert"
                        className="max-w-md rounded-2xl bg-error-container text-on-error-container px-4 py-3 text-sm flex items-start gap-2 border border-error/20"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{msg.content}</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex justify-start">
                    <div className="max-w-[88%] sm:max-w-[75%] rounded-2xl rounded-bl-sm bg-surface-container-low border border-outline-variant/40 text-on-surface px-4 py-3.5 text-sm leading-6 space-y-3">
                      <p className="whitespace-pre-wrap">{msg.content}</p>

                      {msg.corrections && msg.corrections.length > 0 && (
                        <div className="rounded-xl bg-tertiary-container text-on-tertiary-container p-3 space-y-1">
                          <p className="text-xs font-semibold flex items-center gap-1.5">
                            <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                            Poprawki
                          </p>
                          <ul className="list-disc pl-5 text-xs space-y-0.5">
                            {msg.corrections.map((c, idx) => (
                              <li key={idx}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {msg.suggestions && msg.suggestions.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-medium text-on-surface-variant">
                            Sugestie do poćwiczenia:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.suggestions.map((suggestion, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => sendMessage(suggestion)}
                                className="m3-state-layer px-3 py-1.5 rounded-lg bg-secondary-container text-on-secondary-container text-xs font-medium cursor-pointer"
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {msg.encouragement && (
                        <p className="text-xs text-primary font-medium pt-1 border-t border-outline-variant/30">
                          {msg.encouragement}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm bg-surface-container-low border border-outline-variant/40 px-4 py-3 text-sm text-on-surface-variant flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <span>AI Tutor myśli...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Sticky Composer */}
          <div className="sticky bottom-20 md:bottom-0 px-4 sm:px-6 lg:px-8 py-3 bg-surface/95 backdrop-blur-md border-t border-outline-variant/40">
            <div className="flex items-end gap-2 bg-surface-container-high rounded-3xl p-2 pl-4 border border-outline-variant/40">
              <label htmlFor="chat-composer" className="sr-only">
                Wiadomość do AI Tutora
              </label>
              <textarea
                id="chat-composer"
                className="flex-1 h-auto [field-sizing:content] bg-transparent text-on-surface placeholder:text-on-surface-variant py-2 text-sm resize-none min-h-[38px] max-h-[120px] focus:outline-none"
                placeholder={
                  isOnline
                    ? "Napisz swoją wiadomość..."
                    : "Brak połączenia z internetem"
                }
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                disabled={isLoading || !isOnline}
              />
              <button
                type="button"
                onClick={() => sendMessage()}
                disabled={isLoading || !isOnline || !inputValue.trim()}
                aria-label="Wyślij wiadomość"
                className="m3-state-layer w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 disabled:bg-surface-container-highest disabled:text-on-surface-variant disabled:opacity-75 disabled:pointer-events-none cursor-pointer transition-transform active:scale-[0.95]"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};

export default ChatPage;
