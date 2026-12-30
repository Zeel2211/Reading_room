import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/app/lib/auth";
import { db } from "@/src/prisma/db";
import { extractPDFText } from "@/app/lib/extractPDFText";
import { chunkText } from "@/app/lib/chunkText";
import { generateEmbeddings } from "@/app/lib/generateEmbedding";
import { storeChunks } from "@/app/lib/storeChunks";

export async function POST(req: NextRequest) {
    const user = await getCurrentUser();
    if (!user) {
        return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    try {
        const body = await req.json();
        const bookId = Number(body.bookId);
        const blobUrl = typeof body.blobUrl === "string" ? body.blobUrl : "";

        if (!bookId || !blobUrl) {
            return NextResponse.json(
                { error: "bookId and blobUrl are required" },
                { status: 400 }
            );
        }

        // Verify the book belongs to this user
        const book = await db.orm.public.Book
            .where((b) => b.id.eq(bookId))
            .first();
        if (!book || book.userId !== user.id) {
            return NextResponse.json({ error: "Book not found" }, { status: 404 });
        }

        // Mark as indexing
        await db.orm.public.Book
            .where((b) => b.id.eq(bookId))
            .update({ status: "indexing" });

        try {
            // Download the PDF from blob storage
            const response = await fetch(blobUrl);
            if (!response.ok) {
                throw new Error(`Failed to fetch PDF: ${response.statusText}`);
            }
            const buffer = Buffer.from(await response.arrayBuffer());

            // Validate PDF header
            if (buffer.subarray(0, 5).toString() !== "%PDF-") {
                throw new Error("Invalid PDF");
            }

            const bookName = decodeURIComponent(
                blobUrl.split("/").pop() ?? "Untitled"
            ).replace(/_/g, " ");

            // Extract, chunk, embed, store
            const text = await extractPDFText(buffer);
            const chunks = await chunkText(text);
            const embeddings = await generateEmbeddings(chunks);
            await storeChunks(bookName, chunks, embeddings, user.id);

            // Mark as ready
            await db.orm.public.Book
                .where((b) => b.id.eq(bookId))
                .update({ status: "ready" });

            return NextResponse.json({
                message: "Indexing complete",
                bookId,
                totalChunks: chunks.length,
            });
        } catch (error) {
            // Mark as failed
            await db.orm.public.Book
                .where((b) => b.id.eq(bookId))
                .update({ status: "failed" });

            console.error("INDEXING ERROR:", error);
            return NextResponse.json(
                { error: error instanceof Error ? error.message : "Indexing failed" },
                { status: 500 }
            );
        }
    } catch (error) {
        console.error("INDEX REQUEST ERROR:", error);
        return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
}
