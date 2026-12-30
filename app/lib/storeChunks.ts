import { db } from "@/src/prisma/db";

export async function storeChunks(
    bookId: number,
    chunks: string[],
    embeddings: number[][]
) {
    const data = chunks.map((content, index) => ({
        bookId,
        content,
        embedding: embeddings[index],
    }));
    await db.orm.public.Chunks.createAll(data);
    return bookId;
}

export async function createBook(bookName: string, userId: string) {
    return await db.orm.public.Book.create({
        bookName,
        userId,
        status: "indexing",
    });
}

export async function markBookReady(bookId: number) {
    return await db.orm.public.Book
        .where((b) => b.id.eq(bookId))
        .update({ status: "ready" });
}

export async function markBookFailed(bookId: number) {
    return await db.orm.public.Book
        .where((b) => b.id.eq(bookId))
        .update({ status: "failed" });
}
