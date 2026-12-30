type Entry = { count: number; windowStart: number };

// In-memory sliding-window rate limiter keyed by identifier (e.g. IP).
// NOTE: works for local dev / single-instance. On Vercel serverless each
// function instance has its own memory, so production should use Redis /
// Upstash (or Vercel KV) shared across instances.
const store = new Map<string, Entry>();

export function rateLimit(identifier: string, { max, windowMs }: { max: number; windowMs: number }) {
    const now = Date.now();
    const entry = store.get(identifier);

    if (!entry || now - entry.windowStart >= windowMs) {
        store.set(identifier, { count: 1, windowStart: now });
        return { allowed: true, remaining: max - 1, reset: now + windowMs };
    }

    if (entry.count >= max) {
        return { allowed: false, remaining: 0, reset: entry.windowStart + windowMs };
    }

    entry.count += 1;
    return { allowed: true, remaining: max - entry.count, reset: entry.windowStart + windowMs };
}

export function clientIp(req: Request): string {
    const forwarded = req.headers.get("x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0].trim();
    const real = req.headers.get("x-real-ip");
    if (real) return real;
    return "unknown";
}
