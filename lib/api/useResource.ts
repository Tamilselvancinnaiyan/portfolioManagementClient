'use client';
import { useEffect, useState } from 'react';
import { api, errorMessage } from './client';
// Component-owned React state, matching the existing app. No shared cache or
// persistent financial data. Key changes immediately hide prior portfolio data.
export function useResource<T>(path: string | null, revision = 0) {
    const key = `${path}:${revision}`;
    const [result, setResult] = useState<{ key: string; data?: T; error?: string }>({ key: '' });
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        if (!path) return;
        const controller = new AbortController();
        setResult({ key });
        api<T>(path, { signal: controller.signal }).then(data => { if (!controller.signal.aborted) setResult({ key, data }); }).catch(error => { if (!controller.signal.aborted) setResult({ key, error: errorMessage(error) }); });
        return () => controller.abort();
    }, [path, key, retry]);
    const current = result.key === key ? result : { key };
    return { ...current, loading: !!path && current.data === undefined && !current.error, retry: () => setRetry(n => n + 1) };
}
