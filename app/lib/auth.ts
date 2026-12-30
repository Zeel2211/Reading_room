import crypto from 'crypto';
import { cookies } from 'next/headers';
import { db } from '@/src/prisma/db';

const SESSION_COOKIE = "reading_room_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 100_000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    const verify = crypto.pbkdf2Sync(password, salt, 100_000, 64, 'sha512').toString('hex');
    return hash === verify;
}

export function generateToken(): string {
    return crypto.randomBytes(32).toString('hex');
}

export async function getSession() {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const session = await db.orm.public.Session
        .where((s) => s.token.eq(token))
        .first();
    if (!session) return null;
    if (new Date(session.expiresAt) < new Date()) return null;

    return session;
}

export async function getCurrentUser() {
    const session = await getSession();
    if (!session) return null;

    const user = await db.orm.public.User
        .where((u) => u.id.eq(session.userId))
        .first();
    return user;
}

export function sessionCookieOptions(token: string, expiresAt: Date) {
    const isProd = process.env.NODE_ENV === 'production';
    return {
        name: SESSION_COOKIE,
        value: token,
        httpOnly: true,
        sameSite: 'lax' as const,
        secure: isProd,
        path: '/',
        expires: expiresAt,
    };
}
