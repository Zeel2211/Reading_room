import { connection, NextResponse, NextRequest } from "next/server";
import { db } from "@/src/prisma/db";
import { gettingResponse, SelectedBook } from "@/app/lib/gettingResponse";
import { LEVELS, Level } from "@/app/lib/levels";
import { rateLimit, clientIp } from "@/app/lib/rateLimit";
import { getCurrentUser } from "@/app/lib/auth";

export async function POST(req: NextRequest) {
    const user = await getCurrentUser();
    if (!user) {
        return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const ip = clientIp(req);
    const limit = rateLimit(ip, { max: 30, windowMs: 60_000 });
    if (!limit.allowed) {
        return NextResponse.json(
            { error: "Too many requests. Try again later." },
            { status: 429, headers: { "Retry-After": String(Math.ceil((limit.reset - Date.now()) / 1000)) } }
        );
    }

    try {
        const body = await req.json();
        const question = body.question;
        const level: Level = typeof body.level === "string" && body.level in LEVELS ? body.level : "thinking";
        const conversationId = typeof body.conversationId === "string" ? body.conversationId : undefined;

        const books: SelectedBook[] = (Array.isArray(body.books) ? body.books : [])
            .map((b: { bookId: unknown; bookName: unknown }) => ({ bookId: Number(b.bookId), bookName: String(b.bookName ?? "") }))
            .filter((b: SelectedBook) => Number.isInteger(b.bookId) && b.bookId > 0)
            .slice(0, 5);

        if (typeof question !== "string" || !question.trim() || question.length > 2000 || books.length === 0) {
            return NextResponse.json({ error: "A question and at least one book are required (max 2000 chars)" }, { status: 400 });
        }

        const trimmedQuestion = question.trim();

        await connection();

        let convId = conversationId;
        let isNewConversation = false;

        // If no conversationId provided, create a new conversation owned by this user
        if (!convId) {
            const title = trimmedQuestion.slice(0, 60);
            const conversation = await db.orm.public.Conversation.create({
                title,
                userId: user.id,
            });
            if (books.length > 0) {
                const bookData = books.map((b) => ({ conversationId: conversation.id, bookId: b.bookId }));
                await db.orm.public.ConversationBook.createAll(bookData);
            }
            convId = conversation.id;
            isNewConversation = true;
        } else {
            // Verify conversation exists and belongs to this user
            const existing = await db.orm.public.Conversation
                .where((c) => c.id.eq(convId))
                .first();
            if (!existing || existing.userId !== user.id) {
                return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
            }
        }

        // Get conversation history (last 6 messages) if this is a follow-up
        let history: { role: string; content: string }[] = [];
        if (!isNewConversation) {
            const messages = await db.orm.public.Message
                .where((m) => m.conversationId.eq(convId))
                .orderBy((m) => m.createdAt.desc())
                .limit(6)
                .all();
            history = messages
                .reverse()
                .map((m) => ({ role: m.role, content: m.content }));
        }

        // Save user message
        await db.orm.public.Message.create({
            conversationId: convId!,
            userId: user.id,
            role: "user",
            content: trimmedQuestion,
        });

        // Get the answer with history context
        const { answer, sources } = await gettingResponse(trimmedQuestion, books, level, history);

        // Save assistant message with sources
        await db.orm.public.Message.create({
            conversationId: convId!,
            userId: user.id,
            role: "assistant",
            content: answer,
            level,
            sources: JSON.stringify(sources),
        });

        // Update conversation updatedAt
        await db.orm.public.Conversation
            .where((c) => c.id.eq(convId!))
            .update({ updatedAt: new Date() });

        return NextResponse.json({ answer, sources, conversationId: convId });
    } catch (error) {
        console.error("ASK ERROR:", error);
        return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
}