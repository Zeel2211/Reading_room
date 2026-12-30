"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import Sidebar from "@/app/components/Sidebar";
import ChatCenter from "@/app/components/ChatCenter";

export type Book = {
  bookId: number;
  bookName: string;
  author?: string;
};

export type Source = {
  n: number;
  bookId: number;
  bookName: string;
  chunkId: number;
  content: string;
};

export type Message = {
  id: number;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  level?: string | null;
  sources?: Source[] | null;
  createdAt: string;
};

export type Conversation = {
  id: string;
  title: string;
  updatedAt: string;
  createdAt: string;
  bookIds: number[];
  messages?: Message[];
};

// ---------- Auth ----------
type AuthUser = { id: string; email: string; name?: string | null };
type AuthMode = "login" | "register";

type AuthFormProps = {
  authMode: AuthMode;
  authError: string;
  isLoading: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onToggleMode: () => void;
};

function AuthForm({
  authMode,
  authError,
  isLoading,
  onSubmit,
  onToggleMode,
}: AuthFormProps) {
  return (
    <div className="flex h-dvh items-center justify-center bg-[var(--color-composer)] p-4">
      <div className="w-full max-w-[400px]">
        <div className="flex flex-col items-center space-y-6">
          <span className="text-[32px] font-medium italic font-serif text-[var(--color-ink)] tracking-[-0.01em]">
            Reading Room
          </span>
          <p className="text-sm text-center text-[var(--color-text-muted)]">
            Ask questions about your books.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="flex flex-col space-y-3"
          noValidate
        >
          {authMode === "register" && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium">
                Name (optional)
              </label>
              <input
                id="auth-name"
                type="text"
                name="name"
                autoComplete="name"
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-composer)] px-3 py-2 text-sm text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
              />
            </div>
          )}
          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              name="email"
              required
              autoComplete={authMode === "register" ? "email" : "email"}
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-composer)] px-3 py-2 text-sm text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
            />
          </div>
          <div className="relative">
            <label htmlFor="auth-password" className="block text-sm font-medium">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              name="password"
              required
              minLength={8}
              autoComplete={authMode === "register" ? "new-password" : "current-password"}
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-composer)] px-3 py-2 text-sm text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] pr-10"
            />
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                const input = document.getElementById(
                  "auth-password"
                );
                if (!(input instanceof HTMLInputElement)) return;
                input.type = input.type === "password" ? "text" : "password";
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--color-text-muted)] hover:text-[var(--color-ink)] transition-colors"
              aria-label="Toggle password visibility"
            >
              {(() => {
                const el = document.getElementById("auth-password");
                return el instanceof HTMLInputElement
                  ? el.type === "password"
                    ? "👁️"
                    : "🙈"
                  : "👁️";
              })()}
            </button>
          </div>
          {authMode === "register" && (
            <p className="text-xs text-center text-[var(--color-text-muted)]">
              Password must be at least 8 characters.
            </p>
          )}
          {authError && (
            <p className="text-sm text-center text-[var(--color-danger)]">
              {authError}
            </p>
          )}
          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading
              ? authMode === "register"
                ? "Creating account…"
                : "Signing in…"
              : authMode === "register"
                ? "Create account"
                : "Sign in"}
          </button>
        </form>

        <p className="text-sm text-center text-[var(--color-text-muted)]">
          {authMode === "register"
            ? "Already have an account? "
            : "Don't have an account? "}
          <button
            onClick={onToggleMode}
            className="underline hover:text-[var(--color-ink)] transition-colors"
          >
            {authMode === "register" ? "Sign in" : "Create account"}
          </button>
        </p>
      </div>
    </div>
  );
}

type ActiveConversation = {
  id: string;
  bookIds: number[];
  messages: Message[];
} | null;

// Inner component that uses useSearchParams - wrapped in Suspense
function HomeContent() {
  const searchParams = useSearchParams();

  // ---------- Auth state ----------
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [checkingSession, setCheckingSession] = useState(true);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  async function checkSession() {
    try {
      const res = await fetch("/api/auth/session");
      if (res.ok) {
        const data = await res.json();
        if (data.user) setUser(data.user);
      }
    } catch {
      // session check failed - treat as not authenticated
    } finally {
      setCheckingSession(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const name = formData.get("name") as string;
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });
      if (!res.ok) {
        const err = await res.json();
        setAuthError(err.error || "Registration failed");
        return;
      }
      await checkSession();
      setAuthMode("login");
      setAuthError("");
    } catch {
      setAuthError("Registration failed");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const err = await res.json();
        setAuthError(err.error || "Login failed");
        return;
      }
      await checkSession();
      setAuthMode("login");
      setAuthError("");
    } catch {
      setAuthError("Login failed");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setUser(null);
    setAuthError("");
  }

  const initialConversationId = searchParams.get("c");

  const [books, setBooks] = useState<Book[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<ActiveConversation>(
    null
  );
  const [level, setLevel] = useState<
    "summary" | "thinking" | "high" | "deep"
  >("thinking");
  const [isMobile, setIsMobile] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Detect mobile on client side
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const [selectedMessageId, setSelectedMessageId] = useState<number | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  const fetchBooks = useCallback(async () => {
    try {
      const { data } = await axios.get<Book[]>("/api/books");
      const booksWithAuthor = data.map((b) => ({
        ...b,
        author: getBookAuthor(b.bookName),
      }));
      setBooks(booksWithAuthor);
    } catch (error) {
      console.error("Failed to fetch books:", error);
    }
  }, []);

  const fetchConversations = useCallback(async () => {
    try {
      const { data } = await axios.get<Conversation[]>("/api/conversations");
      setConversations(data);
    } catch (error) {
      console.error("Failed to fetch conversations:", error);
    }
  }, []);

  const loadConversation = useCallback(async (id: string) => {
    try {
      const { data } = await axios.get<Conversation>(
        `/api/conversations/${id}`
      );
      // API returns { id, title, createdAt, updatedAt, bookIds, messages } directly
      setActiveConversation({
        id: data.id,
        bookIds: data.bookIds,
        messages: data.messages ?? [],
      });
      const lastAssistant = data.messages
        ?.filter((m) => m.role === "assistant")
        .at(-1);
      if (lastAssistant?.sources) {
        setSelectedMessageId(lastAssistant.id);
      } else {
        setSelectedMessageId(null);
      }
    } catch (error) {
      console.error("Failed to load conversation:", error);
      setActiveConversation(null);
    } finally {
    }
  }, []);

  // Initial load - use async IIFE to avoid sync setState in effect
  useEffect(() => {
    (async () => {
      await checkSession();
      await fetchBooks();
      await fetchConversations();
    })();
  }, [fetchBooks, fetchConversations]);

  // Load active conversation from URL or select first
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // If URL has a conversation ID, load it directly (don't wait for conversations list)
      const initialId = searchParams.get("c");
      if (initialId) {
        await loadConversation(initialId);
        if (!cancelled) {
          // activeConversation already set by loadConversation
        }
        return;
      }

      // No conversation ID in URL - clear to empty state
      if (!cancelled) {
        setActiveConversation(null);
        setSelectedMessageId(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [searchParams, loadConversation]);

  const handleNewChat = () => {
    setActiveConversation(null);
    setSelectedMessageId(null);
    window.history.pushState({}, "", "/");
    if (isMobile) setDrawerOpen(false);
  };

  const handleConversationSelect = (id: string) => {
    window.history.pushState({}, "", `/?c=${id}`);
    if (isMobile) setDrawerOpen(false);
  };

  const handleConversationRename = async (id: string, title: string) => {
    try {
      await axios.patch(`/api/conversations/${id}`, { title });
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title } : c))
      );
    } catch (error) {
      console.error("Failed to rename conversation:", error);
    }
  };

  const handleConversationDelete = async (id: string) => {
    if (!confirm("Delete this conversation?")) return;
    try {
      await axios.delete(`/api/conversations/${id}`);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversation?.id === id) {
        handleNewChat();
      }
    } catch (error) {
      console.error("Failed to delete conversation:", error);
    }
  };

  const handleBookToggle = (bookId: number) => {
    setActiveConversation((prev) => {
      if (!prev) return prev;
      const newBookIds = prev.bookIds.includes(bookId)
        ? prev.bookIds.filter((id) => id !== bookId)
        : [...prev.bookIds, bookId];
      // Limit to 5 books
      if (newBookIds.length > 5) return prev;
      return { ...prev, bookIds: newBookIds };
    });

    // Persist the change to the API if there's an active conversation
    if (activeConversation?.id) {
      const newBookIds = activeConversation.bookIds.includes(bookId)
        ? activeConversation.bookIds.filter((id) => id !== bookId)
        : [...activeConversation.bookIds, bookId];
      if (newBookIds.length <= 5) {
        axios
          .patch(`/api/conversations/${activeConversation.id}`, {
            bookIds: newBookIds,
          })
          .catch(console.error);
      }
    }
  };

  const handleBookUpload = async (bookId?: number) => {
    await fetchBooks();
    if (bookId !== undefined) {
      setActiveConversation((prev) => {
        if (!prev) return prev;
        return prev.bookIds.includes(bookId)
          ? prev
          : { ...prev, bookIds: [...prev.bookIds, bookId] };
      });
    }
  };

  const handleAsk = async (question: string) => {
    if (
      !activeConversation ||
      activeConversation.bookIds.length === 0 ||
      !question.trim() ||
      isAsking
    )
      return;

    const selectedBooks = books.filter((b) =>
      activeConversation.bookIds.includes(b.bookId)
    );
    setIsAsking(true);

    try {
      const { data } = await axios.post("/api/ask", {
        question: question.trim(),
        level,
        books: selectedBooks,
        conversationId: activeConversation.id,
      });

      // Refresh conversations and load the new/updated one
      await fetchConversations();
      if (data.conversationId) {
        window.history.pushState({}, "", `/?c=${data.conversationId}`);
      }
    } catch (error) {
      console.error("Ask error:", error);
      alert("Failed to get answer. Please try again.");
    } finally {
      setIsAsking(false);
    }
  };

  const handleMessageSelect = (messageId: number) => {
    setSelectedMessageId(messageId);
  };

  // Auth gate: show login/register until authenticated
  if (checkingSession) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[var(--color-composer)]">
        Loading…
      </div>
    );
  }
  if (!user) {
    return (
      <AuthForm
        authMode={authMode}
        authError={authError}
        isLoading={authLoading}
        onSubmit={
          authMode === "register" ? handleRegister : handleLogin
        }
        onToggleMode={() =>
          setAuthMode(authMode === "register" ? "login" : "register")
        }
      />
    );
  }

  // Derive everything from activeConversation (single source of truth)
  const messages = activeConversation?.messages ?? [];
  const selectedBookIds = activeConversation?.bookIds ?? [];
  const activeConversationId = activeConversation?.id ?? null;

  const hasBooks = books.length > 0;
  const hasBooksSelected = selectedBookIds.length > 0;

  return (
    <div className="flex h-dvh overflow-hidden bg-[var(--color-composer)]">
      {/* Mobile drawer overlay */}
      {isMobile && drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/25 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <Sidebar
        isOpen={drawerOpen}
        books={books}
        selectedBookIds={selectedBookIds}
        onBookToggle={handleBookToggle}
        onBookUpload={handleBookUpload}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onConversationSelect={handleConversationSelect}
        onConversationRename={handleConversationRename}
        onConversationDelete={handleConversationDelete}
        onNewChat={handleNewChat}
        userEmail={user.email}
        onLogout={handleLogout}
        getBookDotColor={(i) => {
          const colors = [
            "var(--color-b0-dot)",
            "var(--color-b1-dot)",
            "var(--color-b2-dot)",
            "var(--color-b3-dot)",
            "var(--color-b4-dot)",
          ];
          return colors[i % colors.length];
        }}
        cleanBookName={cleanBookName}
        getBookAuthor={getBookAuthor}
      />

      {/* Mobile menu button */}
      {isMobile && !drawerOpen && (
        <button
          onClick={() => setDrawerOpen(true)}
          className="fixed top-4 left-4 z-50 flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-composer)] text-[var(--color-ink)] shadow-sm"
          aria-label="Open navigation"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12h18M3 6h18M3 18h18" />
          </svg>
        </button>
      )}

      {/* Main Chat Area */}
      <main className="flex-1 min-w-0 flex flex-col overflow-hidden relative">
        {/* Header: title only when no conversation */}
        {!activeConversationId && (
          <div className="h-14 shrink-0 border-b border-[var(--color-border)] flex items-center justify-center px-4">
            <span className="text-sm font-medium text-[var(--color-text-muted)]">
              Reading Room
            </span>
          </div>
        )}

        {/* ChatCenter: handles messages, composer, turns, etc. */}
        <ChatCenter
          books={books}
          selectedBookIds={selectedBookIds}
          activeConversationId={activeConversationId}
          level={level}
          onLevelChange={setLevel}
          isLoading={isAsking}
          onAsk={handleAsk}
          messages={messages}
          selectedMessageId={selectedMessageId}
          onMessageSelect={handleMessageSelect}
          hasBooks={hasBooks}
          hasBooksSelected={hasBooksSelected}
        />

        {/* Empty states rendered by page.tsx when no active conversation */}
        {!activeConversationId && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="max-w-[760px] w-full px-4 text-center">
              {!hasBooks && (
                <div className="animate-fade-in">
                  <p className="text-[var(--color-text-secondary)] font-medium mb-2">
                    Upload a PDF to start
                  </p>
                  <button
                    onClick={() => handleBookUpload()}
                    className="w-full btn-outline"
                  >
                    Upload PDF
                  </button>
                </div>
              )}
              {hasBooks && (
                <div className="animate-fade-in">
                  <p className="text-[var(--color-text-secondary)] font-medium">
                    Select a conversation or start a new chat
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh bg-[var(--color-composer)] items-center justify-center">
          Loading…
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}

function cleanBookName(name: string): string {
  return name
    .replace(/\.pdf$/i, "")
    .replace(/_/g, " ")
    .replace(/Timeless Lessons On Wealth Greed And Happiness/gi, "")
    .replace(/Lessons On Wealth Greed And Happiness/gi, "")
    .trim();
}

function getBookAuthor(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("psychology") && lower.includes("money"))
    return "Morgan Housel";
  if (lower.includes("meditations")) return "Marcus Aurelius";
  if (lower.includes("influence")) return "Robert Cialdini";
  return "";
}
