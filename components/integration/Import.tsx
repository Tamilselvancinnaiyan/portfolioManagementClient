'use client';
import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../../lib/api/client';
import type { ImportPreview, ImportStatus } from '../../lib/api/types';
export default function ImportForm({ portfolioId, userId, completed }: { portfolioId: string; userId: string; completed: () => void }) {
    const storageKey = `vestora-import:${userId}:${portfolioId}`;
    const [preview, setPreview] = useState<ImportPreview>(), [job, setJob] = useState<ImportStatus>(), [jobId, setJobId] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [retry, setRetry] = useState(0);
    const completeRef = useRef(completed); completeRef.current = completed;
    useEffect(() => { try { setJobId(sessionStorage.getItem(storageKey) || ''); } catch {} }, [storageKey]);
    useEffect(() => {
        if (!jobId) return;
        const controller = new AbortController(); let timer: ReturnType<typeof setTimeout>;
        const poll = async () => {
            try {
                const result = await api<ImportStatus>(`/portfolios/${portfolioId}/import/${jobId}`, { signal: controller.signal });
                if (controller.signal.aborted) return;
                setJob(result); setError('');
                if (result.status === 'COMPLETED' || result.status === 'FAILED') {
                    try { sessionStorage.removeItem(storageKey); } catch {}
                    if (result.status === 'COMPLETED') completeRef.current();
                } else if (result.status === 'QUEUED') timer = setTimeout(poll, 8000);
            } catch (e) { if (!controller.signal.aborted) setError(errorMessage(e)); }
        };
        void poll();
        return () => { controller.abort(); clearTimeout(timer); };
    }, [jobId, portfolioId, storageKey, retry]);
    const report = preview || job?.report;
    return <div><p>Upload → review → confirm → import.</p><p className="chart-note">CSV header: date,symbol,type,quantity,price,fees. BUY/SELL only; up to 5,000 rows and 1 MiB. Dates use YYYY-MM-DD (UTC).</p><label className="field">CSV file<input type="file" accept=".csv,text/csv" disabled={busy || job?.status === 'QUEUED'} onChange={async e => {
        const file = e.target.files?.[0]; if (!file) return;
        setError(''); setPreview(undefined); setJob(undefined); setJobId('');
        try { sessionStorage.removeItem(storageKey); } catch {}
        if (file.size > 1048576) { setError('Choose a CSV file smaller than 1 MiB.'); return; }
        setBusy(true); const form = new FormData(); form.set('file', file);
        try { setPreview(await api<ImportPreview>(`/portfolios/${portfolioId}/import/preview`, { method: 'POST', body: form })); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
    }}/></label>{busy && <p role="status">Processing…</p>}{report && <><p>{report.totalRows} rows · {report.validRows} valid · {report.invalidRows} invalid · {report.duplicateRows} duplicates</p><p className="chart-note">Only valid nonduplicate rows will import. Intentional identical trades must be entered manually.</p>{report.errors.map((e, i) => <p className="negative" key={i}>Row {e.row}: {e.message}</p>)}</>}{preview && <p className="chart-note">Preview expires: {preview.expiresAt.slice(0, 19)} UTC</p>}{preview && !jobId && <button className="primary" disabled={busy || !preview.validRows} onClick={async () => {
        setBusy(true); setError('');
        try { const result = await api<ImportStatus>(`/portfolios/${portfolioId}/import/confirm`, { method: 'POST', body: { importId: preview.importId } }); setJob(result); try { sessionStorage.setItem(storageKey, preview.importId); } catch {} setJobId(preview.importId); }
        catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
    }}>Confirm import of {preview.validRows} valid rows</button>}{job && <p role="status">Import status: {job.status}{job.status === 'COMPLETED' && ' — portfolio data refreshed.'}</p>}{job?.error && <p role="alert" className="negative">{job.error}</p>}{error && <div role="alert"><p className="negative">{error}</p>{jobId && <button className="secondary" onClick={() => setRetry(n => n + 1)}>Retry status check</button>}</div>}</div>;
}
