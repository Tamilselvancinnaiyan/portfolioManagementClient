'use client';
import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { X, Plus } from 'lucide-react';
import { money } from '../../lib/portfolio';
export const PrivacyContext = createContext(false);
export function Money({ value, currency = 'INR', signed = false }: {
    value: number;
    currency?: string;
    signed?: boolean;
}) { const hidden = useContext(PrivacyContext); return <span className="number">{hidden ? `${currency === 'USD' ? '$' : '₹'} ••••••` : `${signed && value > 0 ? '+' : ''}${money(value, currency)}`}</span>; }
export function Change({ value }: {
    value: number;
}) { const hidden = useContext(PrivacyContext); return <span className={hidden ? 'muted' : value >= 0 ? 'positive' : 'negative'}>{hidden ? '•••' : `${value >= 0 ? '▲' : '▼'} ${Math.abs(value).toFixed(2)}%`}</span>; }
export function EmptyState({ title = 'No investments yet', description = 'Start tracking your portfolio by adding your first transaction.', action }: {
    title?: string;
    description?: string;
    action?: () => void;
}) { return <div className="empty"><h3>{title}</h3><p>{description}</p>{action && <button className="primary" onClick={action}><Plus size={14}/> Add Transaction</button>}</div>; }
export function Skeleton() { return <div className="loading" aria-label="Loading portfolio" role="status"><div className="skeleton summary-skeleton"/>{[1, 2, 3, 4].map(i => <div className="skeleton" key={i}/>)}</div>; }
export function Drawer({ title, close, children, wide = false }: {
    title: string;
    close: () => void;
    children: ReactNode;
    wide?: boolean;
}) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => { const previous = document.activeElement as HTMLElement; const bodyOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; ref.current?.focus(); const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape')
        close(); if (e.key === 'Tab') {
        const elements = ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,textarea,a[href]');
        if (!elements?.length)
            return;
        const first = elements[0], last = elements[elements.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
            e.preventDefault();
            last.focus();
        }
        else if (!e.shiftKey && (document.activeElement === last || document.activeElement === ref.current)) {
            e.preventDefault();
            first.focus();
        }
    } }; document.addEventListener('keydown', onKey); return () => { document.body.style.overflow = bodyOverflow; document.removeEventListener('keydown', onKey); previous?.focus(); }; }, [close]);
    return <div className="backdrop" onMouseDown={e => { if (e.target === e.currentTarget)
        close(); }}><div className={`drawer ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}><header><h2>{title}</h2><button className="icon-button" aria-label="Close drawer" onClick={close}><X size={20}/></button></header>{children}</div></div>;
}
