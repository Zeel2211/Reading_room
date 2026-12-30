import { NextRequest, NextResponse } from "next/server";
import { verifyPassword, generateToken, sessionCookieOptions, SESSION_TTL_MS } from "@/app/lib/auth";
import { db } from "@/src/prisma/db";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        const password = typeof body.password === "string" ? body.password : "";

        if (!email || !password) {
            return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
        }

        const user = await db.orm.public.User.where((u) => u.email.eq(email)).first();
        if (!user) {
            return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
        }

        const valid = verifyPassword(password, user.passwordHash);
        if (!valid) {
            return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
        }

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
        console.error("LOGIN ERROR:", error);
        return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
}
