import { chunkText } from "@/app/lib/chunkText";
import { extractPDFText } from "@/app/lib/extractPDFText";
import { generateEmbeddings } from "@/app/lib/generateEmbedding";
import { storeChunks } from "@/app/lib/storeChunks";
import { NextRequest, NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/app/lib/rateLimit";
import { getCurrentUser } from "@/app/lib/auth";

export async function POST(req: NextRequest) {
    const user = await getCurrentUser();
    if (!user) {
        return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const ip = clientIp(req);
    const limit = rateLimit(ip, { max: 10, windowMs: 60_000 });
    if (!limit.allowed) {
        return NextResponse.json(
            { error: "Too many uploads. Try again later." },
            { status: 429, headers: { "Retry-After": String(Math.ceil((limit.reset - Date.now()) / 1000)) } }
        );
    }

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
        const bookId = await storeChunks(bookName, chunks, embeddings, user.id);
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