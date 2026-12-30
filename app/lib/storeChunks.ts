import { db } from "@/src/prisma/db";

export async function storeChunks(bookName: string, chunks: string[], embeddings: number[][], userId: string) {
    const book = await db.orm.public.Book.create({ bookName, userId })
    const data = chunks.map((content, index) => ({
        bookId: book.id,
        content,
        embedding: embeddings[index]
    }))
    await db.orm.public.Chunks.createAll(data)
    return book.id

}