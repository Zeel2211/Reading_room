"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import Sidebar from "@/app/components/Sidebar";
import ChatCenter from "@/app/components/ChatCenter";
import ConversationSkeleton from "@/app/components/ConversationSkeleton";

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

type ActiveConversation = {
  id: string;
  bookIds: number[];
  messages: Message[];
} | null;

// Book colors by index in library (1st=green, 2nd=terracotta, 3rd=indigo, 4th=ochre, 5th=plum)
const BOOK_DOT_COLORS = [
  "var(--color-b0-dot)",
  "var(--color-b1-dot)",
  "var(--color-b2-dot)",
  "var(--color-b3-dot)",
  "var(--color-b4-dot)",
];

const BOOK_CHIP_COLORS = [
  "var(--color-b0-chip)",
  "var(--color-b1-chip)",
  "var(--color-b2-chip)",
  "var(--color-b3-chip)",
  "var(--color-b4-chip)",
];

const BOOK_BG_COLORS = [
  "var(--color-b0-bg)",
  "var(--color-b1-bg)",
  "var(--color-b2-bg)",
  "var(--color-b3-bg)",
  "var(--color-b4-bg)",
];

function getBookDotColor(libraryIndex: number): string {
  return BOOK_DOT_COLORS[libraryIndex % BOOK_DOT_COLORS.length];
}

function getBookChipColor(libraryIndex: number): string {
  return BOOK_CHIP_COLORS[libraryIndex % BOOK_CHIP_COLORS.length];
}

function getBookBgColor(libraryIndex: number): string {
  return BOOK_BG_COLORS[libraryIndex % BOOK_BG_COLORS.length];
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
  if (lower.includes("psychology") && lower.includes("money")) return "Morgan Housel";
  if (lower.includes("meditations")) return "Marcus Aurelius";
  if (lower.includes("influence")) return "Robert Cialdini";
  return "";
}

// Inner component that uses useSearchParams - wrapped in Suspense
function HomeContent() {
  const searchParams = useSearchParams();
  const initialConversationId = searchParams.get("c");

  const [books, setBooks] = useState<Book[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<ActiveConversation>(null);
  const [level, setLevel] = useState<"summary" | "thinking" | "high" | "deep">("thinking");
  const [isMobile, setIsMobile] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);

  // Detect mobile on client side
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1100);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const [selectedMessageId, setSelectedMessageId] = useState<number | null>(null);

  // Two separate loading states
  const [isLoadingConversation, setIsLoadingConversation] = useState(initialConversationId !== null);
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
      setIsLoadingConversation(true);
      const { data } = await axios.get<Conversation>(`/api/conversations/${id}`);
      // API returns { id, title, createdAt, updatedAt, bookIds, messages } directly
      setActiveConversation({
        id: data.id,
        bookIds: data.bookIds,
        messages: data.messages ?? [],
      });
      // Derive selectedMessageId from messages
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
      setIsLoadingConversation(false);
    }
  }, []);

  // Initial load - use async IIFE to avoid sync setState in effect
  useEffect(() => {
    (async () => {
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
    return () => { cancelled = true; };
  }, [searchParams, loadConversation]);

  const handleNewChat = () => {
    setActiveConversation(null);
    setSelectedMessageId(null);
    window.history.pushState({}, "", "/");
  };

  const handleConversationSelect = (id: string) => {
    window.history.pushState({}, "", `/?c=${id}`);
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
        axios.patch(`/api/conversations/${activeConversation.id}`, { bookIds: newBookIds }).catch(console.error);
      }
    }
  };

  const handleBookUpload = async (bookId: number) => {
    await fetchBooks();
    setActiveConversation((prev) => {
      if (!prev) return prev;
      return prev.bookIds.includes(bookId) ? prev : { ...prev, bookIds: [...prev.bookIds, bookId] };
    });
  };

  const handleAsk = async (question: string) => {
    if (!activeConversation || activeConversation.bookIds.length === 0 || !question.trim() || isAsking) return;

    const selectedBooks = books.filter((b) => activeConversation.bookIds.includes(b.bookId));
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
    if (isMobile) {
      // Mobile sources toggle handled in ChatCenter
    }
  };

  const getBookColorForId = (bookId: number) => {
    const book = books.find((b) => b.bookId === bookId);
    if (!book) return BOOK_DOT_COLORS[0];
    const index = books.findIndex((b) => b.bookId === bookId);
    return getBookDotColor(index);
  };

  // Derive everything from activeConversation (single source of truth)
  const messages = activeConversation?.messages ?? [];
  const selectedBookIds = activeConversation?.bookIds ?? [];
  const activeConversationId = activeConversation?.id ?? null;

  // Show skeleton while loading a conversation
  if (isLoadingConversation) {
    return (
      <Suspense fallback={<div className="flex h-dvh bg-[var(--color-page)] items-center justify-center">Loading...</div>}>
        <ConversationSkeleton />
      </Suspense>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-[var(--color-page)]">
      {/* Left Sidebar */}
      <Sidebar
        isOpen={!isMobile}
        onClose={() => {}}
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
        getBookDotColor={getBookDotColor}
        cleanBookName={cleanBookName}
        getBookAuthor={getBookAuthor}
      />

      {/* Main Chat Area */}
      <main className="flex h-full min-w-0 flex-1 flex-col">
        <ChatCenter
          books={books}
          selectedBookIds={selectedBookIds}
          activeConversationId={activeConversationId}
          level={level}
          onLevelChange={setLevel}
          isLoading={isAsking}
          onAsk={handleAsk}
          messages={messages}
          popoverOpen={popoverOpen}
          onPopoverToggle={setPopoverOpen}
          onBookToggle={handleBookToggle}
          getBookDotColor={getBookDotColor}
          getBookChipColor={getBookChipColor}
          getBookBgColor={getBookBgColor}
          cleanBookName={cleanBookName}
          getBookAuthor={getBookAuthor}
          selectedMessageId={selectedMessageId}
          onMessageSelect={handleMessageSelect}
        />

        {/* Mobile sources toggle removed - handled by disclosure buttons in turns */}
      </main>

      {/* Right Passages Panel - REMOVED per reference */}
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="flex h-dvh bg-[var(--color-page)] items-center justify-center">Loading...</div>}>
      <HomeContent />
    </Suspense>
  );
}