export class ApiError extends Error {
    constructor(message: string, public status: number, public errorCode?: string) { super(message); }
}
export async function api<T>(path: string, options: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
    const multipart = options.body instanceof FormData;
    const response = await fetch('/api/vestora' + path, {
        method: options.method || 'GET', credentials: 'same-origin', cache: 'no-store', signal: options.signal,
        headers: options.body && !multipart ? { 'Content-Type': 'application/json' } : undefined,
        body: options.body === undefined ? undefined : multipart ? options.body as FormData : JSON.stringify(options.body),
    });
    const envelope = await response.json().catch(() => ({ message: 'Invalid server response. Please retry.' }));
    if (!response.ok || envelope.success !== true) {
        if (response.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event('vestora-session-expired'));
        throw new ApiError(Array.isArray(envelope.message) ? envelope.message.join('\n') : envelope.message || 'Request failed', response.status, envelope.errorCode);
    }
    return envelope.data as T;
}
export const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please retry.';
export function query(values: Record<string, string | number>) { return '?' + new URLSearchParams(Object.entries(values).filter(([, v]) => v !== '').map(([k, v]) => [k, String(v)])).toString(); }
