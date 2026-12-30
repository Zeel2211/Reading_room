import { connection, NextResponse } from "next/server";
import { db } from "@/src/prisma/db";
import { getCurrentUser } from "@/app/lib/auth";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  await connection();
  const { id } = await params;

  try {
    const conversation = await db.orm.public.Conversation
      .where((c) => c.id.eq(id))
      .first();

    if (!conversation || conversation.userId !== user.id) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    const [books, messages] = await Promise.all([
      db.orm.public.ConversationBook.where((cb) => cb.conversationId.eq(id)).all(),
      db.orm.public.Message.where((m) => m.conversationId.eq(id)).all(),
    ]);

    const sortedMessages = [...messages].sort((a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    return NextResponse.json({
      id: conversation.id,
      title: conversation.title,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      bookIds: books.map((b) => b.bookId),
      messages: sortedMessages,
    });
  } catch (error) {
    console.error("CONVERSATION GET ERROR:", error);
    return NextResponse.json({ error: "Could not load conversation" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  await connection();
  const { id } = await params;

  try {
    const body = await req.json();
    const title = body.title?.slice(0, 60);
    const bookIds = Array.isArray(body.bookIds)
      ? body.bookIds.map((x: unknown) => Number(x)).filter((x: number) => Number.isInteger(x) && x > 0)
      : undefined;

    const existing = await db.orm.public.Conversation
      .where((c) => c.id.eq(id))
      .first();
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    if (bookIds !== undefined) {
      await db.orm.public.ConversationBook
        .where((cb) => cb.conversationId.eq(id))
        .delete();
      if (bookIds.length > 0) {
        const bookData = bookIds.map((bookId: number) => ({ conversationId: id, bookId }));
        await db.orm.public.ConversationBook.createAll(bookData);
      }
    }

    const updated = await db.orm.public.Conversation
      .where((c) => c.id.eq(id))
      .update({
        ...(title !== undefined && { title }),
        updatedAt: new Date(),
      });

    if (!updated) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    return NextResponse.json({ id: updated.id, title: updated.title });
  } catch (error) {
    console.error("CONVERSATION PATCH ERROR:", error);
    return NextResponse.json({ error: "Could not update conversation" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  await connection();
  const { id } = await params;

  try {
    const existing = await db.orm.public.Conversation
      .where((c) => c.id.eq(id))
      .first();
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    await db.orm.public.Conversation
      .where((c) => c.id.eq(id))
      .delete();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("CONVERSATION DELETE ERROR:", error);
    return NextResponse.json({ error: "Could not delete conversation" }, { status: 500 });
  }
}
