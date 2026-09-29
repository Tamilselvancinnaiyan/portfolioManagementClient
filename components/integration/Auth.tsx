'use client';
import { useEffect, useState } from 'react';
import { api, errorMessage } from '../../lib/api/client';
import type { User } from '../../lib/api/types';
import { Skeleton } from '../common/Financial';
export default function Auth({ children }: { children: (user: User, logout: () => Promise<void>) => React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState(''), [register, setRegister] = useState(false), [busy, setBusy] = useState(false);
    const restore = async () => {
        setLoading(true); setError('');
        try { setUser(await api<User>('/auth/me')); } catch (e) { if (!(e instanceof Error && 'status' in e && e.status === 401)) setError(errorMessage(e)); }
        finally { setLoading(false); }
    };
    useEffect(() => { void restore(); const expire = () => { setUser(null); setError('Your session expired. Please sign in again.'); }; window.addEventListener('vestora-session-expired', expire); return () => window.removeEventListener('vestora-session-expired', expire); }, []);
    const logout = async () => { await api('/auth/logout', { method: 'POST', body: {} }); setUser(null); try { for (const key of Object.keys(sessionStorage)) if (key.startsWith('vestora-import:')) sessionStorage.removeItem(key); } catch {} };
    if (loading) return <main className="auth-card"><Skeleton/></main>;
    if (user) return <>{children(user, logout)}</>;
    return <main className="auth-card"><div className="wordmark">vestora<span>·</span></div><h1>{register ? 'Create your account' : 'Welcome back'}</h1><p className="muted">Your investments, clearly in view.</p><form onSubmit={async e => {
        e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setError('');
        try { await api(`/auth/${register ? 'register' : 'login'}`, { method: 'POST', body: { email: f.get('email'), password: f.get('password'), ...(register ? { name: f.get('name'), baseCurrency: f.get('baseCurrency') } : {}) } }); setUser(await api<User>('/auth/me')); }
        catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
    }}>{register && <label className="field">Name<input name="name" required maxLength={100} autoComplete="name"/></label>}<label className="field">Email<input name="email" required type="email" autoComplete="username" maxLength={254}/></label><label className="field">Password<input name="password" required type="password" minLength={12} maxLength={128} autoComplete={register ? 'new-password' : 'current-password'}/></label>{register && <label className="field">Preferred currency<select name="baseCurrency"><option>INR</option><option>USD</option></select></label>}{error && <p className="negative" role="alert">{error}</p>}<button className="primary" disabled={busy}>{busy ? 'Please wait…' : register ? 'Register' : 'Sign in'}</button></form><button className="watch-toggle" onClick={() => { setRegister(!register); setError(''); }}>{register ? 'Already registered? Sign in' : 'Create an account'}</button><button className="secondary" onClick={restore}>Restore session</button><p className="chart-note">Synthetic mock market prices · No live trading</p></main>;
}
