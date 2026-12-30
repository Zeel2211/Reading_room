"use client";

import type { Source } from "@/app/page";

interface SourcesPanelProps {
  isOpen: boolean;
  onClose: () => void;
  sources: Source[];
  selectedMessageId: number | null;
  getBookDotColor: (libraryIndex: number) => string;
  getBookChipColor: (libraryIndex: number) => string;
  getBookBgColor: (libraryIndex: number) => string;
}

export default function SourcesPanel({
  isOpen,
  onClose,
  sources,
  selectedMessageId,
  getBookDotColor,
  getBookChipColor,
  getBookBgColor,
}: SourcesPanelProps) {
  if (sources.length === 0) {
    return null;
  }

  const passageCount = sources.length;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 md:hidden animate-fade-in"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Passages Panel */}
      <aside
        className={`
          fixed md:relative right-0 top-0 z-50 h-dvh w-[320px] shrink-0 flex flex-col overflow-hidden
          border-l border-[var(--color-border)]
          transition-transform duration-200 ease-out
          ${isOpen ? "translate-x-0" : "translate-x-full md:translate-x-0"}
        `}
        role="complementary"
        aria-label="Passages used"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--color-border)] shrink-0">
          <h3 className="text-sm font-medium text-[var(--color-text)]">
            Passages used ({passageCount})
          </h3>
          <button
            className="md:hidden p-1.5 rounded-lg hover:bg-[var(--color-selected)] text-[var(--color-text-muted)] transition-colors"
            onClick={onClose}
            aria-label="Close passages"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Passages List */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
          {sources.map((source) => (
            <SourceCard
              key={source.n}
              source={source}
              isSelected={source.n === selectedMessageId}
              getBookDotColor={getBookDotColor}
              getBookChipColor={getBookChipColor}
              getBookBgColor={getBookBgColor}
            />
          ))}
        </div>
      </aside>
    </>
  );
}

interface SourceCardProps {
  source: Source;
  isSelected: boolean;
  getBookDotColor: (libraryIndex: number) => string;
  getBookChipColor: (libraryIndex: number) => string;
  getBookBgColor: (libraryIndex: number) => string;
}

function SourceCard({ source, isSelected, getBookDotColor, getBookChipColor, getBookBgColor }: SourceCardProps) {
  // Find library index from the source - we need to get it from the global books list
  // For now, use a simple approach - the source has bookId which we can use
  // In practice, this would need the books list to find the library index
  const libraryIndex = 0; // placeholder
  const dotColor = getBookDotColor(libraryIndex);
  const chipColor = getBookChipColor(libraryIndex);
  const bgColor = getBookBgColor(libraryIndex);
  const preview = source.content.slice(0, 300).replace(/\n+/g, " ").trim();

  return (
    <div
      className={`rounded-xl p-3 border transition-all ${isSelected ? "bg-[var(--color-selected)]" : "bg-transparent hover:bg-[var(--color-selected)]"}`}
      style={{
        borderLeftColor: chipColor,
        borderLeftWidth: isSelected ? "3px" : "2px",
      }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-[8px] h-[8px] rounded-full mt-[2px] flex-shrink-0"
          style={{ backgroundColor: dotColor }}
          aria-hidden="true"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="font-mono text-xs font-medium px-[6px] py-[1px] rounded-[6px]"
              style={{
                backgroundColor: bgColor,
                borderColor: chipColor,
                color: chipColor,
              }}
            >
              [{source.n}]
            </span>
            <span className="text-xs font-medium text-[var(--color-text)] truncate">
              {source.bookName.replace(/\.pdf$/i, "").replace(/[_-]/g, " ").trim()}
            </span>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed line-clamp-4">
            {preview}{source.content.length > 300 ? "…" : ""}
          </p>
        </div>
      </div>
    </div>
  );
}