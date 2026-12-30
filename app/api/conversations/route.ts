import { connection, NextResponse } from "next/server";
import { db } from "@/src/prisma/db";
import { getCurrentUser } from "@/app/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  await connection();
  try {
    const conversations = await db.orm.public.Conversation
      .select("id", "title", "updatedAt", "createdAt")
      .where((c) => c.userId.eq(user.id))
      .orderBy((c) => c.updatedAt.desc())
      .all();

    // Fetch bookIds for each conversation
    const conversationsWithBooks = await Promise.all(
      conversations.map(async (conv) => {
        const books = await db.orm.public.ConversationBook
          .where((cb) => cb.conversationId.eq(conv.id))
          .select("bookId")
          .all();
        return {
          ...conv,
          bookIds: books.map((b) => b.bookId),
        };
      })
    );

    return NextResponse.json(conversationsWithBooks);
  } catch (error) {
    console.error("CONVERSATIONS LIST ERROR:", error);
    return NextResponse.json({ error: "Could not load conversations" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  await connection();
  try {
    const body = await req.json();
    const title = (body.title ?? "New chat").slice(0, 60);
    const bookIds = Array.isArray(body.bookIds) ? body.bookIds.map((x: unknown) => Number(x)).filter((x: number) => Number.isInteger(x) && x > 0) : [];

    const conversation = await db.orm.public.Conversation.create({
      title,
      userId: user.id,
    });

    if (bookIds.length > 0) {
      const bookData = bookIds.map((bookId: number) => ({
        conversationId: conversation.id,
        bookId,
      }));
      await db.orm.public.ConversationBook.createAll(bookData);
    }

    return NextResponse.json({ id: conversation.id, title: conversation.title });
  } catch (error) {
    console.error("CONVERSATIONS CREATE ERROR:", error);
    return NextResponse.json({ error: "Could not create conversation" }, { status: 500 });
  }
}
