import { chunkText } from "@/app/lib/chunkText";
import { extractPDFText } from "@/app/lib/extractPDFText";
import { generateEmbeddings } from "@/app/lib/generateEmbedding";
import {
    createBook,
    storeChunks,
    markBookReady,
    markBookFailed,
} from "@/app/lib/storeChunks";
import { NextRequest, NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/app/lib/rateLimit";
import { getCurrentUser } from "@/app/lib/auth";
import { db } from "@/src/prisma/db";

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

    // Check if this is a blob-url notification (JSON body) or a direct file upload
    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
        // Large-file flow: client uploaded to blob storage, notifying us to index
        const body = await req.json();
        const { blobUrl, bookName } = body;
        if (typeof blobUrl !== "string" || !blobUrl) {
            return NextResponse.json({ error: "blobUrl is required" }, { status: 400 });
        }

        const book = await createBook(bookName ?? blobUrl.split("/").pop() ?? "Untitled", user.id);

        return NextResponse.json({
            message: "Book record created. Upload PDF to blob storage, then call /api/index.",
            bookId: book.id,
            status: "uploading",
        });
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

        // Create book record first with indexing status
        const book = await createBook(bookName, user.id);

        try {
            const text = await extractPDFText(buffer);
            const chunks = await chunkText(text);
            const embeddings = await generateEmbeddings(chunks);
            await storeChunks(book.id, chunks, embeddings);
            await markBookReady(book.id);

            console.log("Stored:", bookName, chunks.length, book.id);

            return NextResponse.json({
                message: "Successfully stored",
                totalChunks: chunks.length,
                bookId: book.id,
            });
        } catch (error) {
            // Mark book as failed on embedding or storage error
            await markBookFailed(book.id);

            const message = error instanceof Error ? error.message : "Something went wrong";
            console.error("INGESTION ERROR:", { bookId: book.id, bookName, error: message });

            return NextResponse.json(
                {
                    error:
                        message.includes("DEGRADED") || message.includes("embedding")
                            ? "Embedding service unavailable, try again later"
                            : message,
                },
                { status: 500 }
            );
        }
    } catch (error) {
        console.error("INGESTION ERROR:", error instanceof Error ? error.message : error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Something went wrong" },
            { status: 500 }
        );
    }
}
