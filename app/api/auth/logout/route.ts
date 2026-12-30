import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/src/prisma/db";

const SESSION_COOKIE = "reading_room_session";

export async function POST() {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get(SESSION_COOKIE)?.value;

        if (token) {
            await db.orm.public.Session.where((s) => s.token.eq(token)).delete();
        }

        const response = NextResponse.json({ ok: true });
        response.cookies.set(SESSION_COOKIE, "", {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 0,
        });
        return response;
    } catch (error) {
        console.error("LOGOUT ERROR:", error);
        return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
}
