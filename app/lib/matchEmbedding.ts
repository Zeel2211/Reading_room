import { db } from "@/src/prisma/db";
import { searchEmbedding } from "./searchEmbedding";

export async function matchEmbedding(question: string, bookId: number, limit = 7) {
    const queryVector = await searchEmbedding(question)
    return await db.orm.public.Chunks
        .where((c) => c.bookId.eq(Number(bookId)))
        .orderBy((c) => c.embedding.cosineDistance(queryVector).asc())
        .limit(limit)
        .all()
}