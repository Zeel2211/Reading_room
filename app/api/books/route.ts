import { db } from "@/src/prisma/db";
import { connection, NextResponse } from "next/server";
import { getCurrentUser } from "@/app/lib/auth";

export async function GET() {
    const user = await getCurrentUser();
    if (!user) {
        return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    await connection()

    try {
        const books = await db.orm.public.Book
            .where((b) => b.userId.eq(user.id))
            .select("id", "bookName").all()
        return NextResponse.json(
            books.map((b) => ({ bookId: b.id, bookName: b.bookName }))
        )
    } catch (error) {
        console.error("BOOKS ERROR:", error)
        return NextResponse.json({ error: "Could not load books" }, { status: 500 })
    }
}