import { randomBytes } from 'node:crypto';
// Server-only opaque sessions. A single Next.js process is required; use a shared
// encrypted session store plus distributed refresh lock before scaling replicas.
export interface Tokens { accessToken: string; refreshToken: string }
export interface Session { tokens: Tokens; expiresAt: number; refresh?: Promise<void>; revoked: boolean }
const globals = globalThis as typeof globalThis & { vestoraSessions?: Map<string, Session> };
const sessions = globals.vestoraSessions ??= new Map<string, Session>();
export const sessionCookie = process.env.NODE_ENV === 'production' ? '__Host-vestora-session' : 'vestora-session';
export const apiOrigin = () => (process.env.VESTORA_API_ORIGIN || 'http://localhost:3001').replace(/\/$/, '');
export function createSession(tokens: Tokens) {
    for (const [id, s] of sessions) if (s.expiresAt < Date.now()) sessions.delete(id);
    const id = randomBytes(32).toString('hex');
    sessions.set(id, { tokens, expiresAt: Date.now() + 7 * 86400000, revoked: false });
    return id;
}
export function getSession(id: string) {
    const s = sessions.get(id);
    if (!s || s.revoked || s.expiresAt < Date.now()) { sessions.delete(id); return undefined; }
    return s;
}
export function removeSession(id: string) { const s = sessions.get(id); if (s) s.revoked = true; sessions.delete(id); }
export async function upstream(path: string, init: RequestInit = {}) {
    return fetch(apiOrigin() + path, { ...init, cache: 'no-store', signal: AbortSignal.timeout(30000) });
}
export async function authenticatedRequest(session: Session, path: string, init: RequestInit = {}) {
    const send = () => upstream(path, { ...init, headers: { ...Object.fromEntries(new Headers(init.headers)), Authorization: `Bearer ${session.tokens.accessToken}` } });
    const used = session.tokens.accessToken;
    let result = await send();
    if (result.status !== 401) return result;
    if (session.revoked) return result;
    // A completed rotation may already have replaced the token used by this request.
    if (session.tokens.accessToken === used) {
        if (!session.refresh) session.refresh = (async () => {
            try {
                const response = await upstream('/auth/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: session.tokens.refreshToken }) });
                if (!response.ok) throw new Error('Session expired');
                const envelope = await response.json();
                if (!envelope.success || !envelope.data?.accessToken || !envelope.data?.refreshToken) throw new Error('Invalid refresh response');
                session.tokens = envelope.data;
                session.expiresAt = Date.now() + 7 * 86400000;
            } catch (error) { session.revoked = true; throw error; }
        })().finally(() => { session.refresh = undefined; });
        try { await session.refresh; } catch { return result; }
    }
    if (session.revoked) return result;
    result = await send(); // Exactly one retry, including for mutation requests rejected by authentication.
    if (result.status === 401) session.revoked = true;
    return result;
}
