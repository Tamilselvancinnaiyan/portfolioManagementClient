import { NextRequest, NextResponse } from 'next/server';
import contract from '../../../../docs/backend-openapi.json';
import { authenticatedRequest, createSession, getSession, removeSession, sessionCookie, upstream } from '../../../../lib/api/session';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const routes = Object.entries(contract.paths).map(([path, methods]) => ({ pattern: new RegExp('^' + path.replace(/\{[^}]+\}/g, '[A-Za-z0-9_-]+') + '$'), methods }));
const fail = (message: string, status: number) => NextResponse.json({ success: false, message, errorCode: status === 401 ? 'SESSION_EXPIRED' : 'API_ERROR' }, { status, headers: { 'Cache-Control': 'no-store' } });
async function handler(request: NextRequest, { params }: { params: { path: string[] } }) {
    const path = '/' + params.path.join('/');
    const method = request.method.toLowerCase();
    if (!routes.some(r => r.pattern.test(path) && method in r.methods) || path === '/auth/refresh') return fail('Route not available', 404);
    if (method !== 'get' && request.headers.get('origin') !== request.nextUrl.origin) return fail('Request must originate from this application', 403);
    const id = request.cookies.get(sessionCookie)?.value || '';
    const session = getSession(id);
    try {
        if (path === '/auth/logout') {
            removeSession(id);
            if (session) {
                await session.refresh?.catch(() => {});
                await upstream('/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: session.tokens.refreshToken }) }).catch(() => {});
            }
            const result = NextResponse.json({ success: true, data: { loggedOut: true }, message: 'Logged out' });
            result.cookies.set(sessionCookie, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
            return result;
        }
        const login = path === '/auth/login' || path === '/auth/register';
        if (!login && !session) return fail('Please sign in to continue', 401);
        // Buffer the body so a single authentication retry can replay multipart CSV too.
        if (Number(request.headers.get('content-length')) > 1100000) return fail('File must be at most 1 MiB', 413);
        const body = method === 'get' ? undefined : await request.arrayBuffer();
        if (body && body.byteLength > 1100000) return fail('File must be at most 1 MiB', 413);
        const init: RequestInit = { method: request.method, body, headers: { 'Content-Type': request.headers.get('content-type') || 'application/json' } };
        const response = login ? await upstream(path, init) : await authenticatedRequest(session!, path + request.nextUrl.search, init);
        const data = await response.json();
        let result: NextResponse;
        if (login && response.ok && data.success) {
            removeSession(id);
            const newId = createSession(data.data);
            result = NextResponse.json({ success: true, data: { authenticated: true }, message: data.message });
            result.cookies.set(sessionCookie, newId, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 86400 });
        } else {
            result = NextResponse.json(data, { status: response.status });
            if (session?.revoked) { removeSession(id); result.cookies.set(sessionCookie, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 }); }
        }
        result.headers.set('Cache-Control', 'no-store');
        return result;
    } catch { return fail('Cannot reach Vestora. Check that the backend is running and retry.', 502); }
}
export { handler as GET, handler as POST, handler as PATCH, handler as DELETE };
