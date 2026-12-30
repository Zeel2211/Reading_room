"use client";

import axios from "axios";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { LEVELS, Level } from "@/app/lib/levels";

export type Book = { bookId: number; bookName: string };
type Message = { role: "user" | "assistant" | "error"; text: string };
type Props = { books: Book[]; selectedIds: number[]; onChangeSelected: (ids: number[]) => void };

const styles: Record<Message["role"], string> = {
  user: "ml-auto bg-blue-600 text-white",
  assistant: "bg-zinc-900 border border-zinc-800",
  error: "bg-red-950 border border-red-900 text-red-300",
};

export default function AskBook({ books, selectedIds, onChangeSelected }: Props) {
  const [question, setQuestion] = useState("");
  const [level, setLevel] = useState<Level>("thinking");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const selected = books.filter((b) => selectedIds.includes(b.bookId));

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function toggle(id: number) {
    onChangeSelected(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);
  }

  async function handleAsk() {
    const q = question.trim();
    if (selected.length === 0 || !q || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setQuestion("");
    setLoading(true);

    try {
      const { data } = await axios.post("/api/ask", { question: q, level, books: selected });
      setMessages((prev) => [...prev, { role: "assistant", text: data.answer }]);
    } catch (err) {
      const reason = axios.isAxiosError(err) ? err.response?.data?.error || err.message : "Something went wrong";
      setMessages((prev) => [...prev, { role: "error", text: reason }]);
    } finally {
      setLoading(false);
    }
  }

  const bookLabel =
    selected.length === 0 ? "Select books" : selected.length === 1 ? selected[0].bookName : `${selected.length} books selected`;

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex-1 space-y-3 overflow-y-auto">
        {messages.length === 0 && (
          <p className="flex h-full items-center justify-center text-sm text-zinc-400">
            {selected.length ? `Ask anything about ${selected.map((b) => b.bookName).join(" + ")}` : "Upload or select a book to start"}
          </p>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`w-fit max-w-[85%] space-y-2 rounded-2xl px-4 py-3 text-sm leading-relaxed ${styles[m.role]}`}>
            <div className="space-y-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mt-1 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_h3]:font-semibold [&_strong]:text-white">
              <ReactMarkdown>{m.text}</ReactMarkdown>
            </div>
          </div>
        ))}

        {loading && (
          <p className="animate-pulse text-sm text-zinc-400">
            {level === "deep" ? "Thinking deeply, this can take a minute..." : "Searching the books..."}
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-2 focus-within:border-blue-500">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && handleAsk()}
          placeholder="Ask something about the selected books..."
          aria-label="Question"
          className="w-full bg-transparent px-2 py-2 text-sm outline-none"
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <details className="relative">
              <summary className="cursor-pointer list-none truncate rounded-lg border border-zinc-700 px-2 py-1.5 text-xs">
                {bookLabel}
              </summary>
              <div className="absolute bottom-full z-10 mb-2 max-h-60 w-64 overflow-y-auto rounded-xl border border-zinc-700 bg-zinc-900 p-2 shadow-lg">
                {books.length === 0 && <p className="px-2 py-1 text-xs text-zinc-400">No books yet</p>}
                {books.map((b) => (
                  <label key={b.bookId} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-zinc-800">
                    <input type="checkbox" checked={selectedIds.includes(b.bookId)} onChange={() => toggle(b.bookId)} />
                    <span className="truncate">{b.bookName}</span>
                  </label>
                ))}
              </div>
            </details>

            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as Level)}
              aria-label="Thinking level"
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs"
            >
              {(Object.keys(LEVELS) as Level[]).map((k) => (
                <option key={k} value={k}>{LEVELS[k].label}</option>
              ))}
            </select>
          </div>

          <button
            onClick={handleAsk}
            disabled={selected.length === 0 || !question.trim() || loading}
            className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50"
          >
            Ask
          </button>
        </div>
      </div>
    </section>
  );
}