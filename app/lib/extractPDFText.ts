import { CanvasFactory } from "pdf-parse/worker";
import { PDFParse } from "pdf-parse";

// lines checked at the top and bottom of each page
const EDGE = 2;
const normalize = (line: string) => line.toLowerCase().replace(/\d+/g, "#").replace(/\s+/g, " ").trim();
const isEdge = (i: number, total: number) => i < EDGE || i >= total - EDGE;

function cleanPages(pages: string[]) {
    const pageLines = pages.map((p) => p.split("\n").map((l) => l.trim()).filter(Boolean));

    // count how often each top/bottom line appears
    const counts = new Map<string, number>();
    for (const lines of pageLines) {
        lines.forEach((line, i) => {
            if (!isEdge(i, lines.length)) return;
            const key = normalize(line);
            counts.set(key, (counts.get(key) ?? 0) + 1);
        });
    }

    const text = pageLines
        .map((lines) =>
            lines
                .filter((line, i) => {
                    if (!isEdge(i, lines.length)) return true;
                    const pageNumber = /^(page\s*)?(\d+|[ivxl]+)$/i.test(line);
                    const repeated = (counts.get(normalize(line)) ?? 0) >= 3;
                    return !pageNumber && !repeated;
                })
                .join("\n")
        )
        .join("\n");

    return text
        .replace(/(\p{L})-\n(\p{Ll})/gu, "$1$2")
        .replace(/([.!?]["”’]?)\n/g, "$1\n\n")
        .replace(/(?<!\n)\n(?!\n)/g, " ")
        .replace(/[ \t]+/g, " ")
        .trim();
}

export async function extractPDFText(buffer: Buffer) {
    const parser = new PDFParse({ data: buffer, CanvasFactory });
    try {
        const result = await parser.getText();
        return cleanPages(result.pages.map((p) => p.text));
    } finally {
        await parser.destroy();
    }
}