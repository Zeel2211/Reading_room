"use client";

import { useRef, useState, useEffect } from "react";
import type { Book, Source, Message } from "@/app/page";

interface ChatCenterProps {
  books: Book[];
  selectedBookIds: number[];
  activeConversationId: string | null;
  level: "summary" | "thinking" | "high" | "deep";
  onLevelChange: (level: "summary" | "thinking" | "high" | "deep") => void;
  isLoading: boolean;
  onAsk: (question: string) => void;
  messages: Message[];
  popoverOpen: boolean;
  onPopoverToggle: (open: boolean) => void;
  onBookToggle: (bookId: number) => void;
  getBookDotColor: (libraryIndex: number) => string;
  getBookChipColor: (libraryIndex: number) => string;
  getBookBgColor: (libraryIndex: number) => string;
  cleanBookName: (name: string) => string;
  getBookAuthor: (name: string) => string;
  selectedMessageId: number | null;
  onMessageSelect: (messageId: number, sources: Source[]) => void;
}

const LEVELS = {
  summary: { label: "Summary" },
  thinking: { label: "Thinking" },
  high: { label: "High" },
  deep: { label: "Deep" },
} as const;

export default function ChatCenter({
  books,
  selectedBookIds,
  activeConversationId,
  level,
  onLevelChange,
  isLoading,
  onAsk,
  messages,
  popoverOpen,
  onPopoverToggle,
  onBookToggle,
  getBookDotColor,
  getBookChipColor,
  getBookBgColor,
  cleanBookName,
  getBookAuthor,
  selectedMessageId,
  onMessageSelect,
}: ChatCenterProps) {
  const [question, setQuestion] = useState("");
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Auto-scroll when loading finishes
  useEffect(() => {
    if (!isLoading && messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [isLoading]);

  // Close popover on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        onPopoverToggle(false);
      }
    }
    if (popoverOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [popoverOpen, onPopoverToggle]);

  // Close popover on Escape
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && popoverOpen) {
        onPopoverToggle(false);
      }
    }
    if (popoverOpen) {
      document.addEventListener("keydown", handleEscape);
    }
    return () => document.removeEventListener("keydown", handleEscape);
  }, [popoverOpen, onPopoverToggle]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = () => {
    const q = question.trim();
    if (selectedBookIds.length === 0 || !q || isLoading) return;
    onAsk(q);
    setQuestion("");
    textareaRef.current?.style.setProperty("height", "auto");
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setQuestion(e.target.value);
    const textarea = e.target;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  };

  const selectedBooks = books.filter((b) => selectedBookIds.includes(b.bookId));

  // Build turns: pair each user message with the following assistant message
  const turns: Array<{
    user: Message;
    assistant: Message | null;
    passageCount: number;
    bookIds: number[];
  }> = [];

  for (let i = 0; i < messages.length; i++) {
    if (messages[i].role === "user") {
      const assistant = messages[i + 1]?.role === "assistant" ? messages[i + 1] : null;
      const sources = assistant?.sources
        ? typeof assistant.sources === "string"
          ? JSON.parse(assistant.sources)
          : assistant.sources
        : [];
      const bookIds = activeConversationId ? selectedBookIds : [];
      turns.push({
        user: messages[i],
        assistant,
        passageCount: sources.length,
        bookIds,
      });
    }
  }

  return (
    <div className="flex h-full min-w-0 flex-col">
      {/* Messages Area */}
      <div
        ref={messagesContainerRef}
        className="flex-1 min-h-0 overflow-y-auto px-[56px] py-[36px] pb-[24px]"
        role="log"
        aria-live="polite"
        aria-label="Conversation"
      >
        <div className="max-w-[740px] mx-auto">
          {isLoading && messages.length === 0 && (
            <div className="flex items-center justify-center py-4">
              <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)]">
                <div className="w-4 h-4 border-2 border-[var(--color-border)] border-t-[var(--color-accent)] rounded-full animate-spin" />
                <span>
                  {level === "deep"
                    ? "Thinking deeply, this can take about a minute..."
                    : "Searching the books..."}
                </span>
              </div>
            </div>
          )}

          {!isLoading && messages.length === 0 && !activeConversationId && (
            <div className="flex h-full items-center justify-center">
              <div className="text-center px-6 animate-fade-in">
                <svg
                  className="mx-auto mb-4 w-12 h-12 text-[var(--color-border)]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
                <p className="text-[var(--color-text-secondary)]">
                  Select a conversation or start a new chat
                </p>
              </div>
            </div>
          )}

          {!isLoading && messages.length === 0 && activeConversationId && selectedBookIds.length === 0 && (
            <div className="flex h-full items-center justify-center">
              <p className="text-[var(--color-text-muted)] text-center px-6">
                Select at least one book to start asking questions
              </p>
            </div>
          )}

          {turns.map((turn, turnIndex) => (
            <Turn
              key={turn.user.id}
              turn={turn}
              turnIndex={turnIndex}
              isLast={turnIndex === turns.length - 1}
              selectedMessageId={selectedMessageId}
              onMessageSelect={onMessageSelect}
              getBookDotColor={getBookDotColor}
              getBookChipColor={getBookChipColor}
              getBookBgColor={getBookBgColor}
              cleanBookName={cleanBookName}
              getBookAuthor={getBookAuthor}
              books={books}
              level={level}
            />
          ))}
        </div>
      </div>

      {/* Composer */}
      <div className="flex-none px-[56px] pb-[24px]">
        <div className="composer relative max-w-[740px] mx-auto bg-[var(--color-composer)] border border-[var(--color-border-strong)] rounded-[18px] p-[14px]">
          {/* Books Popover */}
          <div
            ref={popoverRef}
            className={`pop absolute left-[14px] bottom-[calc(100%+8px)] w-[330px] bg-[var(--color-composer)] border border-[var(--color-border-strong)] rounded-[14px] p-[8px] ${popoverOpen ? "block" : "hidden"}`}
            role="dialog"
            aria-label="Choose books"
          >
            <div className="label px-[10px] py-[8px] pb-[6px]">Books for this chat</div>
            {books.map((book, libraryIndex) => {
              const isSelected = selectedBookIds.includes(book.bookId);
              const dotColor = getBookDotColor(libraryIndex);
              return (
                <label
                  key={book.bookId}
                  className={`lib flex items-center gap-[12px] px-[10px] py-[8px] rounded-lg cursor-pointer ${isSelected ? "on" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => {
                      if (!isSelected && selectedBookIds.length >= 5) return;
                      onBookToggle(book.bookId);
                    }}
                    className="box"
                  />
                  <span className="book-dot" style={{ backgroundColor: dotColor }} aria-hidden="true" />
                  <div className="text-[15px] font-normal leading-[1.25] font-serif truncate text-[var(--color-ink)]">
                    {cleanBookName(book.bookName)}
                  </div>
                </label>
              );
            })}
            <div className="foot px-[10px] py-[8px] pb-[4px] text-[12px] font-normal font-ui text-[var(--color-text-muted)]">
              {selectedBookIds.length} selected
            </div>
          </div>

          <textarea
            ref={textareaRef}
            value={question}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask something about the selected books…"
            disabled={selectedBookIds.length === 0 || isLoading}
            className="w-full h-[44px] border-0 outline-0 resize-none bg-transparent text-[var(--color-ink)] text-[16px] leading-[1.5] font-ui p-[4px_6px]"
            aria-label="Question"
            style={{ minHeight: "44px", maxHeight: "120px" }}
          />
          <div className="crow flex items-center justify-between gap-[12px] flex-wrap mt-[6px]">
            <div className="cleft flex items-center gap-[10px] flex-wrap">
              <button
                className="chip-books flex items-center gap-[8px] px-[11px] py-[7px] border border-[var(--color-outline)] rounded-[10px] bg-transparent text-[var(--color-ink)] text-[13px] font-medium font-ui"
                aria-haspopup="dialog"
                aria-expanded={popoverOpen}
                onClick={() => onPopoverToggle(!popoverOpen)}
              >
                <span className="composer-dots">
                  {selectedBooks.slice(0, 3).map((book, _idx) => (
                    <i
                      key={book.bookId}
                      style={{ backgroundColor: getBookDotColor(books.findIndex(b => b.bookId === book.bookId)) }}
                      aria-hidden="true"
                    />
                  ))}
                  {selectedBooks.length > 3 && (
                    <i style={{ backgroundColor: getBookDotColor(books.findIndex(b => b.bookId === selectedBooks[3].bookId)) }} aria-hidden="true" />
                  )}
                </span>
                <span>{selectedBooks.length} {selectedBooks.length === 1 ? "book" : "books"}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
              <div className="seg flex gap-[2px] p-[3px] rounded-[11px] bg-[var(--color-selected)]" role="group" aria-label="Thinking level">
                {(Object.keys(LEVELS) as Array<keyof typeof LEVELS>).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onLevelChange(lvl)}
                    className={`px-[12px] py-[7px] rounded-[8px] text-[13px] font-medium font-ui transition-colors ${
                      level === lvl
                        ? "bg-[var(--color-ink)] text-[var(--color-page)]"
                        : "text-[var(--color-text-secondary)] hover:text-[var(--color-ink)]"
                    }`}
                    aria-pressed={level === lvl}
                  >
                    {LEVELS[lvl].label}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={selectedBookIds.length === 0 || !question.trim() || isLoading}
              className="send w-[40px] h-[40px] rounded-full border-0 bg-[var(--color-accent)] text-[var(--color-on-accent)] flex items-center justify-center transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Send question"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface TurnProps {
  turn: {
    user: Message;
    assistant: Message | null;
    passageCount: number;
    bookIds: number[];
  };
  turnIndex: number;
  isLast: boolean;
  selectedMessageId: number | null;
  onMessageSelect: (messageId: number, sources: Source[]) => void;
  getBookDotColor: (libraryIndex: number) => string;
  getBookChipColor: (libraryIndex: number) => string;
  getBookBgColor: (libraryIndex: number) => string;
  cleanBookName: (name: string) => string;
  getBookAuthor: (name: string) => string;
  books: Book[];
  level: "summary" | "thinking" | "high" | "deep";
}

function Turn({
  turn,
  turnIndex,
  isLast,
  getBookDotColor,
  getBookChipColor,
  getBookBgColor,
  cleanBookName,
  books,
  level,
}: TurnProps) {
  const { user, assistant, passageCount, bookIds } = turn;
  const [passagesOpen, setPassagesOpen] = useState(false);
  const [highlightedCitation, setHighlightedCitation] = useState<number | null>(null);

  const sources = assistant?.sources
    ? typeof assistant.sources === "string"
      ? JSON.parse(assistant.sources)
      : assistant.sources
    : [];

  // Build asking across pills from bookIds (library order)
  const askingPills = bookIds
    .map((bookId) => {
      const book = books.find((b) => b.bookId === bookId);
      if (!book) return null;
      const libraryIndex = books.findIndex((b) => b.bookId === bookId);
      return (
        <span
          key={bookId}
          className="pill"
          style={{
            color: getBookChipColor(libraryIndex),
            backgroundColor: getBookBgColor(libraryIndex),
          }}
        >
          {cleanBookName(book.bookName)}
        </span>
      );
    })
    .filter(Boolean);

  const handleCitationClick = (citationNum: number) => {
    setHighlightedCitation(citationNum);
    setPassagesOpen(true);
  };

  return (
    <section className={`turn pb-[30px] ${isLast ? "border-b-0" : "border-b border-[var(--color-border)]"} ${turnIndex === 0 ? "pt-0" : "pt-[30px]"}`}>
      <div className="asking flex flex-wrap items-center gap-[8px] text-[13px] font-ui text-[var(--color-text-muted)]">
        Asking across {askingPills}
      </div>
      <h2 className="q text-[32px] leading-[1.2] font-medium font-serif text-[var(--color-ink)] tracking-[-0.015em] mt-[14px] mb-[8px]">
        {user.content}
      </h2>
      <div className="meta text-[13px] font-ui text-[var(--color-text-muted)]">
        {level === "deep" ? "Deep thinking" : level.charAt(0).toUpperCase() + level.slice(1)} · {passageCount} passage{passageCount !== 1 ? "s" : ""} read from {bookIds.length} book{bookIds.length !== 1 ? "s" : ""}
      </div>
      {assistant && (
      <div className="answer font-serif text-[18px] leading-[1.75] text-[var(--color-text)] mt-[18px]">
      <AnswerWithCitations
        content={assistant.content}
        sources={sources}
        onCitationClick={handleCitationClick}
        books={books}
        getBookChipColor={getBookChipColor}
        getBookBgColor={getBookBgColor}
      />
      </div>
      )}
      <button
        className="pbtn inline-flex items-center gap-[8px] px-[12px] py-[6px] border border-[var(--color-border)] rounded-full bg-transparent text-[var(--color-text-secondary)] text-[13px] font-medium font-ui mt-[18px]"
        aria-expanded={passagesOpen}
        onClick={() => setPassagesOpen(!passagesOpen)}
      >
        Passages used ({passageCount})
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ transform: passagesOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }} aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {passagesOpen && (
        <div className="plist">
          {sources.map((source: Source, idx: number) => (
            <div
              key={source.n}
              className={`p-item ${highlightedCitation === source.n ? "hl" : ""}`}
              onClick={() => setHighlightedCitation(source.n)}
            >
              <span
                className={`n cite-${books.findIndex((b: Book) => b.bookId === source.bookId) % 5}`}
                style={{
                  color: getBookChipColor(books.findIndex((b: Book) => b.bookId === source.bookId)),
                  backgroundColor: getBookBgColor(books.findIndex((b: Book) => b.bookId === source.bookId)),
                }}
              >
                {source.n}
              </span>
              <div>
                <div className="src font-semibold text-[12px] font-ui" style={{ color: getBookChipColor(books.findIndex((b: Book) => b.bookId === source.bookId)) }}>
                  {cleanBookName(source.bookName)}
                </div>
                <div className="txt text-[14px] leading-[1.55] font-ui text-[var(--color-text-secondary)] mt-[2px]">
                  {source.content.slice(0, 300).replace(/\n+/g, " ").trim()}{source.content.length > 300 ? "…" : ""}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function AnswerWithCitations({
  content,
  sources,
  onCitationClick,
  books,
  getBookChipColor,
  getBookBgColor,
}: {
  content: string;
  sources: Source[];
  onCitationClick: (n: number) => void;
  books: Book[];
  getBookChipColor: (libraryIndex: number) => string;
  getBookBgColor: (libraryIndex: number) => string;
}) {
  // Replace [n] patterns with clickable citation spans
  // First, strip whitespace before [n] to keep citations attached to preceding word
  let html = content.replace(/\s+(\[\d+\])/g, '$1');

  const citationRegex = /\[(\d+)\]/g;

  html = html.replace(citationRegex, (match, numStr) => {
    const num = parseInt(numStr, 10);
    const source = sources.find((s) => s.n === num);
    const libraryIndex = source ? books.findIndex((b) => b.bookId === source.bookId) : 0;
    const chipColor = getBookChipColor(libraryIndex);
    const bgColor = getBookBgColor(libraryIndex);
    return `<span class="cite cite-${libraryIndex % 5}" style="color:${chipColor};background:${bgColor}" data-citation="${num}">${num}</span>`;
  });

  // Convert simple markdown to HTML
  // Handle paragraphs, strong, emphasis
  html = html
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br />');

  // Wrap in paragraphs if not already
  if (!html.startsWith('<p>')) {
    html = '<p>' + html + '</p>';
  }

  // Use dangerouslySetInnerHTML for the processed HTML
  const handleClick = (e: React.MouseEvent<HTMLSpanElement>) => {
    const target = e.target as HTMLElement;
    const citationNum = parseInt(target.getAttribute('data-citation') || '0', 10);
    if (citationNum) {
      onCitationClick(citationNum);
    }
  };

  return (
    <div className="answer font-serif text-[18px] leading-[1.75] text-[var(--color-text)]" dangerouslySetInnerHTML={{ __html: html }} onClick={handleClick} />
  );
}