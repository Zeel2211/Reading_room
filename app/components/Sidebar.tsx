"use client";

import { useState, useRef, useEffect } from "react";
import BookUpload from "@/app/components/BookUpload";
import type { Book, Conversation } from "@/app/page";

interface SidebarProps {
  isOpen: boolean;
  books: Book[];
  selectedBookIds: number[];
  onBookToggle: (bookId: number) => void;
  onBookUpload: () => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onConversationSelect: (id: string) => void;
  onConversationRename: (id: string, title: string) => void;
  onConversationDelete: (id: string) => void;
  onNewChat: () => void;
  userEmail: string;
  onLogout: () => void;
  getBookDotColor: (libraryIndex: number) => string;
  cleanBookName: (name: string) => string;
  getBookAuthor: (name: string) => string;
}

export default function Sidebar({
  isOpen,
  books,
  selectedBookIds,
  onBookToggle,
  onBookUpload,
  conversations,
  activeConversationId,
  onConversationSelect,
  onConversationRename,
  onConversationDelete,
  onNewChat,
  userEmail,
  onLogout,
  getBookDotColor,
  cleanBookName,
  getBookAuthor,
}: SidebarProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const renameInputRef = useRef<HTMLInputElement>(null);
  const [hoveredConversation, setHoveredConversation] = useState<string | null>(null);

  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  const handleRenameStart = (id: string, title: string) => {
    setRenamingId(id);
    setRenameValue(title);
  };

  const handleRenameConfirm = (id: string) => {
    if (renameValue.trim()) {
      onConversationRename(id, renameValue.trim());
    }
    setRenamingId(null);
    setRenameValue("");
  };

  const handleRenameCancel = () => {
    setRenamingId(null);
    setRenameValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent, id: string) => {
    if (e.key === "Enter") handleRenameConfirm(id);
    if (e.key === "Escape") handleRenameCancel();
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/25 backdrop-blur-sm"
          onClick={() => {}}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed md:relative left-0 top-0 z-50 h-[100dvh] w-[280px] shrink-0 flex flex-col overflow-hidden
          border-r border-[var(--color-border)]
          transition-transform duration-200 ease-out
          ${isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
        role="navigation"
        aria-label="Conversations and library"
      >
        {/* Header: wordmark */}
        <div className="flex items-center gap-2 p-4 border-b border-[var(--color-border)] shrink-0">
          <span className="text-[28px] font-medium italic font-serif text-[var(--color-ink)] tracking-[-0.01em]">
            Reading Room
          </span>
        </div>

        {/* New chat */}
        <button
          onClick={onNewChat}
          className="btn-primary w-full mt-4"
          aria-label="New chat"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>New chat</span>
        </button>

        {/* Conversations Section */}
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-3 py-2 shrink-0">
            <h3 className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">
              Conversations
            </h3>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-1">
            {conversations.length === 0 ? (
              <p className="px-2 py-4 text-sm text-[var(--color-text-muted)] text-center">
                No conversations yet
              </p>
            ) : (
              conversations.map((conv) => {
                const isActive = activeConversationId === conv.id;
                const isHovered = hoveredConversation === conv.id;
                const showActions = isHovered || isActive || renamingId === conv.id;

                return (
                  <div
                    key={conv.id}
                    className="relative group"
                    onMouseEnter={() => setHoveredConversation(conv.id)}
                    onMouseLeave={() => setHoveredConversation(null)}
                  >
                    {renamingId === conv.id ? (
                      <input
                        ref={renameInputRef}
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => handleKeyDown(e, conv.id)}
                        onBlur={() => handleRenameConfirm(conv.id)}
                        className="w-full px-3 py-2 rounded-lg bg-[var(--color-page)] border border-[var(--color-accent)] text-sm text-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
                        aria-label="Rename conversation"
                      />
                    ) : (
                      <button
                        onClick={() => onConversationSelect(conv.id)}
                        className={`w-full px-3 py-2.5 rounded-lg text-left text-sm transition-colors ${isActive ? "bg-[var(--color-selected)]" : "hover:bg-[var(--color-page)]"}`}
                        aria-current={isActive ? "page" : undefined}
                      >
                        <div className="truncate font-medium text-[var(--color-ink)]">
                          {conv.title}
                        </div>
                        <div className="truncate text-[12px] mt-1 text-[var(--color-text-muted)]">
                          {new Date(conv.updatedAt).toLocaleDateString()}
                        </div>
                      </button>
                    )}

                    {showActions && !renamingId && (
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRenameStart(conv.id, conv.title);
                          }}
                          className="p-1.5 rounded hover:bg-[var(--color-page)] text-[var(--color-text-muted)] transition-colors"
                          aria-label="Rename"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onConversationDelete(conv.id);
                          }}
                          className="p-1.5 rounded hover:bg-[var(--color-page)] text-[var(--color-danger)] transition-colors"
                          aria-label="Delete"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Library Section */}
        <div className="border-t border-[var(--color-border)] shrink-0 max-h-[40%] flex flex-col overflow-hidden">
          <h3 className="px-3 py-2 text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider shrink-0">
            Library
          </h3>

          <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-2">
            {books.length === 0 ? (
              <p className="px-2 py-2 text-sm text-[var(--color-text-muted)] text-center">
                No books yet
              </p>
            ) : (
              books.map((book, libraryIndex) => {
                const isSelected = selectedBookIds.includes(book.bookId);
                const dotColor = getBookDotColor(libraryIndex);

                return (
                  <label
                    key={book.bookId}
                    className={`flex cursor-pointer items-center gap-[12px] rounded-lg px-[12px] py-[10px] transition-colors ${isSelected ? "bg-[var(--color-selected)]" : "hover:bg-[var(--color-page)]"}`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onBookToggle(book.bookId)}
                      className="box"
                      aria-label={`Select ${cleanBookName(book.bookName)}`}
                    />
                    <span className="book-dot" style={{ backgroundColor: dotColor }} aria-hidden="true" />
                    <div style={{ minWidth: 0 }}>
                      <div className="text-[16px] font-normal leading-[1.25] font-serif truncate text-[var(--color-ink)]">
                        {cleanBookName(book.bookName)}
                      </div>
                      <div className="text-[12px] mt-1 font-normal font-ui text-[var(--color-text-muted)]">
                        {getBookAuthor(book.bookName)}
                      </div>
                    </div>
                  </label>
                );
              })
            )}
          </div>

          <div className="p-3 border-t border-[var(--color-border)] shrink-0">
            <button
              onClick={onBookUpload}
              className="w-full btn-outline disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Upload PDF
            </button>
          </div>
        </div>

        {/* Account row */}
        <div className="p-3 border-t border-[var(--color-border)] shrink-0 flex items-center gap-2">
          <span className="truncate text-sm text-[var(--color-text-muted)]" title={userEmail}>
            {userEmail}
          </span>
          <button
            onClick={onLogout}
            className="text-xs rounded-lg border border-[var(--color-outline)] bg-transparent px-2.5 py-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-page)] transition-colors"
          >
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
