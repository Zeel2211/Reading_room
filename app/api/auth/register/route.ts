import { NextRequest, NextResponse } from "next/server";
import { hashPassword, generateToken, sessionCookieOptions, SESSION_TTL_MS } from "@/app/lib/auth";
import { db } from "@/src/prisma/db";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        const password = typeof body.password === "string" ? body.password : "";
        const name = typeof body.name === "string" ? body.name.trim() : undefined;

        if (!email || !password) {
            return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
        }
        if (password.length < 8) {
            return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
        }

        const existing = await db.orm.public.User.where((u) => u.email.eq(email)).first();
        if (existing) {
            return NextResponse.json({ error: "Email already registered" }, { status: 409 });
        }

        const passwordHash = hashPassword(password);
        const user = await db.orm.public.User.create({ email, passwordHash, name });

        const token = generateToken();
        const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
        await db.orm.public.Session.create({ userId: user.id, token, expiresAt });

        const response = NextResponse.json({
            id: user.id,
            email: user.email,
            name: user.name,
        });
        response.cookies.set(sessionCookieOptions(token, expiresAt));
        return response;
    } catch (error) {
        console.error("REGISTER ERROR:", error);
        return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
}
