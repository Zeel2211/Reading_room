"use client";

export default function ConversationSkeleton() {
  return (
    <div className="flex h-dvh bg-[var(--color-page)] overflow-hidden">
      {/* Left Sidebar Skeleton */}
      <aside className="w-72 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-sidebars)] flex flex-col">
        <div className="p-4 border-b border-[var(--color-border)]">
          <div className="h-5 w-3/4 bg-[var(--color-border)] rounded animate-pulse-soft" />
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-20 bg-[var(--color-panels)] rounded-lg animate-pulse-soft" />
          ))}
        </div>
      </aside>

      {/* Main Chat Area Skeleton */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="h-14 shrink-0 border-b border-[var(--color-border)] bg-[var(--color-sidebars)] animate-pulse-soft" />
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="max-w-[90%] h-24 bg-[var(--color-panels)] rounded-2xl animate-pulse-soft" />
          ))}
        </div>
        <div className="shrink-0 border-t border-[var(--color-border)] bg-[var(--color-composer)] p-3">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-2 mb-2">
              <div className="h-10 w-32 bg-[var(--color-panels)] rounded-lg animate-pulse-soft" />
              <div className="h-10 w-48 bg-[var(--color-panels)] rounded-lg animate-pulse-soft" />
            </div>
            <div className="h-16 bg-[var(--color-page)] border border-[var(--color-border)] rounded-xl animate-pulse-soft" />
          </div>
        </div>
      </main>

      {/* Right Sources Panel Skeleton */}
      <aside className="w-80 shrink-0 border-l border-[var(--color-border)] bg-[var(--color-sidebars)]">
        <div className="h-full p-4 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 bg-[var(--color-panels)] rounded-lg animate-pulse-soft" />
          ))}
        </div>
      </aside>
    </div>
  );
}