import { generateText } from "ai";
import { LEVELS, Level } from "./levels";
import { matchEmbedding } from "./matchEmbedding";
import { model } from "./model/model";
import { SYSTEM_PROMPT } from "./detailedPrompt"; // your detailed prompt variable

export type SelectedBook = { bookId: number; bookName: string };

const MULTI_BOOK_RULES = `
## Multiple books
Each excerpt names the book it comes from.
- Say which book each idea comes from.
- When several books are selected, point out where they agree, differ or complement each other, but only when the excerpts support it.
- If only some books address the question, say so.`;

async function expandQuery(question: string) {
    const { text } = await generateText({
        model,
        temperature: 0.3,
        prompt: `Write 2 different search queries that would find passages in a book that help answer the question below. Use different wording, one query per line, no numbering.\n\nQuestion: ${question}`,
    });
    return text.split("\n").map((q) => q.trim()).filter(Boolean).slice(0, 2);
}

async function retrieve(queries: string[], books: SelectedBook[], budget: number) {
    const perBook = Math.max(3, Math.ceil(budget / books.length));

    const batches = await Promise.all(
        queries.flatMap((q) =>
            books.map(async (b) => {
                const rows = await matchEmbedding(q, b.bookId, perBook);
                return rows.map((r) => ({ ...r, bookName: b.bookName }));
            })
        )
    );

    const unique = new Map<unknown, (typeof batches)[number][number]>();
    for (const row of batches.flat()) if (!unique.has(row.id)) unique.set(row.id, row);
    return [...unique.values()].slice(0, budget);
}

export async function gettingResponse(question: string, books: SelectedBook[], level: Level, history: { role: string; content: string }[] = []) {
    const cfg = LEVELS[level];

    // If there's history, rewrite the question into a standalone search query
    let searchQuery = question;
    if (history.length > 0) {
        const { text: rewritten } = await generateText({
            model,
            temperature: 0.1,
            system: "Rewrite the user's latest question into a standalone search query that captures what they're looking for. Use the conversation history for context. Output ONLY the rewritten query, nothing else.",
            prompt: `History:\n${history.map(m => `${m.role}: ${m.content}`).join("\n")}\n\nLatest question: ${question}\n\nStandalone search query:`,
        });
        searchQuery = rewritten.trim();
    }

    const extra = cfg.queries > 1 ? await expandQuery(searchQuery).catch(() => []) : [];
    const matches = await retrieve([searchQuery, ...extra], books, cfg.budget);

    if (matches.length === 0) {
        return { answer: "These books have no indexed text. Try uploading them again.", sources: [] };
    }

    const excerpts = matches
        .map((m, i) => `<excerpt number="${i + 1}" book="${m.bookName}">\n${m.content}\n</excerpt>`)
        .join("\n");

    const system = `${SYSTEM_PROMPT}\n${books.length > 1 ? MULTI_BOOK_RULES : ""}\n\n## Depth\n${cfg.instruction}\nCite excerpts like [1] or [2][3].`;
    const bookList = books.map((b) => b.bookName).join(", ");
    const base = `Books: ${bookList}\n\n<excerpts>\n${excerpts}\n</excerpts>\n\nQuestion: ${question}`;

    let prompt = base;

    if (cfg.steps > 1) {
        // deep mode: first collect notes, then write the answer from them
        const { text: notes } = await generateText({
            model,
            temperature: 0.1,
            system: "Extract notes only. Use only the excerpts.",
            prompt: `${base}\n\nList the key points from each book that are relevant to the question, with excerpt numbers. Add the connections, agreements and contradictions between books. Keep it short.`,
        });
        prompt = `${base}\n\n<notes>\n${notes}\n</notes>\n\nWrite the final answer using the notes, and check every claim against the excerpts.`;
    }

    // Include history in the prompt for the final answer
    const historyText = history.length > 0
        ? `\n\n<conversation_history>\n${history.map(m => `${m.role}: ${m.content}`).join("\n")}\n</conversation_history>\n`
        : "";

    const { text } = await generateText({ model, system, prompt: prompt + historyText, temperature: 0.2 });

    return { answer: text, sources: matches.map((m, i) => ({ n: i + 1, bookId: m.id, bookName: m.bookName, chunkId: m.id, content: m.content })) };
}