import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  BookOpen,
  Send,
  Plus,
  Trash2,
  Menu,
  X,
  Sun,
  Moon,
  MessageSquare,
  Loader2,
} from "lucide-react";
import type { Conversation, Message } from "@shared/schema";
import { PerplexityAttribution } from "@/components/PerplexityAttribution";

type ConversationSummary = {
  id: string;
  title: string;
  createdAt: number;
  messageCount: number;
};

function formatMarkdown(text: string): string {
  // Convert markdown to HTML
  let html = text;

  // Headers
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h2>$1</h2>');

  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  // Italic
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Blockquotes
  html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');

  // Merge consecutive blockquotes
  html = html.replace(/<\/blockquote>\n<blockquote>/g, '<br/>');

  // Unordered lists
  html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`);

  // Ordered lists
  html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

  // Horizontal rules
  html = html.replace(/^---$/gm, '<hr/>');

  // Inline code
  html = html.replace(/`(.+?)`/g, '<code>$1</code>');

  // Paragraphs: wrap remaining bare text lines
  html = html.replace(/^(?!<[hubloi]|<\/|<hr)(.+)$/gm, '<p>$1</p>');

  // Remove empty paragraphs
  html = html.replace(/<p><\/p>/g, '');

  return html;
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex w-full mb-4 ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[85%] md:max-w-[75%] ${
          isUser
            ? "bg-primary text-primary-foreground rounded-2xl rounded-br-md px-4 py-3"
            : "bg-card border border-card-border rounded-2xl rounded-bl-md px-5 py-4"
        }`}
      >
        {isUser ? (
          <p className="text-sm leading-relaxed">{message.content}</p>
        ) : (
          <div
            className="scripture-prose text-sm leading-relaxed"
            dangerouslySetInnerHTML={{ __html: formatMarkdown(message.content) }}
          />
        )}
      </div>
    </div>
  );
}

function WelcomeScreen() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6">
      <div className="mb-6">
        <svg
          width="64"
          height="64"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="mx-auto"
          aria-label="Berean logo"
        >
          {/* Open book shape */}
          <path
            d="M8 16C8 16 16 12 32 12C48 12 56 16 56 16V52C56 52 48 48 32 48C16 48 8 52 8 52V16Z"
            stroke="hsl(var(--primary))"
            strokeWidth="2"
            fill="none"
          />
          {/* Center spine */}
          <line
            x1="32"
            y1="12"
            x2="32"
            y2="48"
            stroke="hsl(var(--primary))"
            strokeWidth="2"
          />
          {/* Page lines left */}
          <line x1="14" y1="22" x2="28" y2="20" stroke="hsl(var(--primary))" strokeWidth="1" opacity="0.4" />
          <line x1="14" y1="28" x2="28" y2="26" stroke="hsl(var(--primary))" strokeWidth="1" opacity="0.4" />
          <line x1="14" y1="34" x2="28" y2="32" stroke="hsl(var(--primary))" strokeWidth="1" opacity="0.4" />
          <line x1="14" y1="40" x2="28" y2="38" stroke="hsl(var(--primary))" strokeWidth="1" opacity="0.4" />
          {/* Page lines right */}
          <line x1="36" y1="20" x2="50" y2="22" stroke="hsl(var(--primary))" strokeWidth="1" opacity="0.4" />
          <line x1="36" y1="26" x2="50" y2="28" stroke="hsl(var(--primary))" strokeWidth="1" opacity="0.4" />
          <line x1="36" y1="32" x2="50" y2="34" stroke="hsl(var(--primary))" strokeWidth="1" opacity="0.4" />
          <line x1="36" y1="38" x2="50" y2="40" stroke="hsl(var(--primary))" strokeWidth="1" opacity="0.4" />
          {/* Cross above */}
          <line x1="32" y1="2" x2="32" y2="10" stroke="hsl(var(--primary))" strokeWidth="2" />
          <line x1="28" y1="5" x2="36" y2="5" stroke="hsl(var(--primary))" strokeWidth="2" />
        </svg>
      </div>
      <h1 className="text-xl font-semibold mb-2 text-foreground">Berean</h1>
      <p className="text-sm text-muted-foreground max-w-md mb-8 leading-relaxed">
        Search the scriptures daily. Ask any question about life, theology, or
        doctrine, and receive answers grounded in the King James Bible.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg w-full">
        {[
          "What does the Bible say about forgiveness?",
          "Explain the doctrine of the Trinity",
          "Find verses about strength in hard times",
          "What is the meaning of agape love?",
        ].map((q) => (
          <button
            key={q}
            className="text-left text-xs leading-relaxed p-3 rounded-lg border border-border bg-card hover:bg-accent transition-colors text-muted-foreground"
            data-testid={`suggestion-${q.slice(0, 20).replace(/\s/g, "-")}`}
            data-suggestion={q}
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

function ThinkingIndicator() {
  return (
    <div className="flex justify-start mb-4">
      <div className="bg-card border border-card-border rounded-2xl rounded-bl-md px-5 py-4">
        <div className="flex items-center gap-2 text-muted-foreground text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Searching the scriptures...</span>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [inputValue, setInputValue] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Apply dark mode
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  // Fetch all conversations for sidebar
  const { data: conversations = [] } = useQuery<ConversationSummary[]>({
    queryKey: ["/api/conversations"],
  });

  // Fetch active conversation
  const { data: activeConversation } = useQuery<Conversation>({
    queryKey: ["/api/conversations", activeConversationId],
    enabled: !!activeConversationId,
  });

  // Ask question mutation
  const askMutation = useMutation({
    mutationFn: async ({
      question,
      conversationId,
    }: {
      question: string;
      conversationId?: string;
    }) => {
      const res = await apiRequest("POST", "/api/ask", {
        question,
        conversationId,
      });
      return (await res.json()) as Conversation;
    },
    onSuccess: (data) => {
      setActiveConversationId(data.id);
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      queryClient.invalidateQueries({
        queryKey: ["/api/conversations", data.id],
      });
    },
  });

  // Delete conversation mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/conversations/${id}`);
    },
    onSuccess: () => {
      setActiveConversationId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
    },
  });

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages, askMutation.isPending]);

  const handleSubmit = (text?: string) => {
    const question = text || inputValue.trim();
    if (!question || askMutation.isPending) return;
    setInputValue("");
    askMutation.mutate({
      question,
      conversationId: activeConversationId || undefined,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // Handle suggestion clicks via event delegation
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest("[data-suggestion]");
      if (target) {
        const q = target.getAttribute("data-suggestion");
        if (q) handleSubmit(q);
      }
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [activeConversationId, askMutation.isPending]);

  const messages = activeConversation?.messages || [];

  return (
    <div className="flex h-[100dvh] bg-background overflow-hidden">
      {/* Sidebar overlay on mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed md:relative z-40 h-full w-72 bg-sidebar border-r border-sidebar-border
          flex flex-col transition-transform duration-200
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
      >
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">Berean</span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setDarkMode(!darkMode)}
              data-testid="theme-toggle"
              aria-label={`Switch to ${darkMode ? "light" : "dark"} mode`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 md:hidden"
              onClick={() => setSidebarOpen(false)}
              data-testid="close-sidebar"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="px-3 mb-3">
          <Button
            className="w-full justify-start gap-2 text-sm"
            variant="secondary"
            onClick={() => {
              setActiveConversationId(null);
              setSidebarOpen(false);
            }}
            data-testid="new-conversation"
          >
            <Plus className="w-4 h-4" />
            New Question
          </Button>
        </div>

        <Separator />

        <ScrollArea className="flex-1 px-2 py-2">
          {conversations.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-8 px-4">
              Your conversations will appear here
            </p>
          ) : (
            <div className="space-y-0.5">
              {conversations.map((c) => (
                <div
                  key={c.id}
                  className={`group flex items-center gap-2 rounded-md px-3 py-2 cursor-pointer text-sm transition-colors hover-elevate ${
                    activeConversationId === c.id
                      ? "bg-accent text-accent-foreground"
                      : "text-sidebar-foreground"
                  }`}
                  onClick={() => {
                    setActiveConversationId(c.id);
                    setSidebarOpen(false);
                  }}
                  data-testid={`conversation-${c.id}`}
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate flex-1 text-xs">{c.title}</span>
                  <button
                    className="opacity-0 group-hover:opacity-100 shrink-0 p-1 rounded hover:bg-destructive/10 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteMutation.mutate(c.id);
                    }}
                    data-testid={`delete-conversation-${c.id}`}
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="w-3 h-3 text-destructive" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="p-3 border-t border-sidebar-border">
          <PerplexityAttribution />
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-background/80 backdrop-blur-sm">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 md:hidden"
            onClick={() => setSidebarOpen(true)}
            data-testid="open-sidebar"
          >
            <Menu className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary md:hidden" />
            <h2 className="text-sm font-medium truncate">
              {activeConversation
                ? activeConversation.title
                : "Ask a question about Scripture"}
            </h2>
          </div>
        </header>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 && !askMutation.isPending ? (
            <WelcomeScreen />
          ) : (
            <div className="max-w-3xl mx-auto px-4 py-6">
              {messages.map((m) => (
                <MessageBubble key={m.id} message={m} />
              ))}
              {askMutation.isPending && <ThinkingIndicator />}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="border-t border-border bg-background p-4">
          <div className="max-w-3xl mx-auto flex items-end gap-3">
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about Scripture..."
                className="resize-none min-h-[44px] max-h-[160px] pr-12 text-sm rounded-xl bg-card border-card-border"
                rows={1}
                data-testid="question-input"
              />
            </div>
            <Button
              size="icon"
              className="h-11 w-11 rounded-xl shrink-0"
              onClick={() => handleSubmit()}
              disabled={!inputValue.trim() || askMutation.isPending}
              data-testid="submit-question"
              aria-label="Send question"
            >
              {askMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
          <p className="text-center text-xs text-muted-foreground mt-2">
            All scripture from the King James Version
          </p>
        </div>
      </main>
    </div>
  );
}
