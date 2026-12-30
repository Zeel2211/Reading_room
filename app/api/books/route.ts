import { db } from "@/src/prisma/db";
import { connection, NextResponse } from "next/server";

export async function GET() {
    await connection()

    try {
        const books = await db.orm.public.Book.select("id", "bookName").all()
        return NextResponse.json(
            books.map((b) => ({ bookId: b.id, bookName: b.bookName }))
        )
    } catch (error) {
        console.error("BOOKS ERROR:", error)
        return NextResponse.json({ error: "Could not load books" }, { status: 500 })
    }
}