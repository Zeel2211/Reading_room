import { chunkText } from "@/app/lib/chunkText";
import { extractPDFText } from "@/app/lib/extractPDFText";
import { generateEmbeddings } from "@/app/lib/generateEmbedding";
import { storeChunks } from "@/app/lib/storeChunks";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    try {
        const buffer = Buffer.from(await req.arrayBuffer());

        const MAX_UPLOAD_BYTES = 4.5 * 1024 * 1024;
        if (buffer.length > MAX_UPLOAD_BYTES) {
            return NextResponse.json({ error: "File too large (max 4.5 MB)" }, { status: 413 });
        }

        if (buffer.subarray(0, 5).toString() !== "%PDF-") {
            return NextResponse.json({ error: "Invalid PDF" }, { status: 400 });
        }

        const bookName = decodeURIComponent(req.headers.get("x-book-name") ?? "Untitled");

        const text = await extractPDFText(buffer);
        const chunks = await chunkText(text);
        const embeddings = await generateEmbeddings(chunks);
        const bookId = await storeChunks(bookName, chunks, embeddings);
        console.log("Stored:", bookName, chunks.length, bookId);

        return NextResponse.json({
            message: "Successfully stored",
            totalChunks: chunks.length,
            bookId,
        });
    } catch (error) {
        console.error("INGESTION ERROR:", error);

        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Something went wrong" },
            { status: 500 }
        );
    }
}