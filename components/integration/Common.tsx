'use client';
import { useContext, type ReactNode } from 'react';
import { EmptyState, Money, PrivacyContext, Skeleton } from '../common/Financial';
import type { Decimal, Paginated, Transaction, Currency } from '../../lib/api/types';
export function Percent({ value }: { value: Decimal | null }) {
    const hidden = useContext(PrivacyContext);
    return <span>{hidden ? '•••' : value === null ? 'Insufficient data' : `${Number(value).toFixed(2)}%`}</span>;
}
export function Value({ value, currency }: { value: Decimal; currency: string }) { return <Money value={Number(value)} currency={currency}/>; }
export function Status({ loading, error, retry, children }: { loading: boolean; error?: string; retry: () => void; children: ReactNode }) {
    if (loading) return <Skeleton/>;
    if (error) return <div className="notice" role="alert"><span>{error}</span><button className="secondary" onClick={retry}>Retry</button></div>;
    return <>{children}</>;
}
export function Pager({ pagination, setPage }: { pagination: Paginated<unknown>['pagination']; setPage: (n: number) => void }) {
    return <div className="table-footer"><button className="secondary" disabled={pagination.page <= 1} onClick={() => setPage(pagination.page - 1)}>Previous</button><span>Page {pagination.page} of {Math.max(1, pagination.totalPages)} · {pagination.total} records</span><button className="secondary" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage(pagination.page + 1)}>Next</button></div>;
}
export function TransactionsTable({ rows, currency, edit, remove }: { rows: Transaction[]; currency: Currency; edit?: (t: Transaction) => void; remove?: (t: Transaction) => void }) {
    const hidden = useContext(PrivacyContext);
    return <div className="table-shell"><table><thead><tr>{['Date (UTC)', 'Stock', 'Type', 'Quantity', 'Price', 'Cash amount', 'Fees', ...(edit ? ['Actions'] : [])].map(s => <th key={s}>{s}</th>)}</tr></thead><tbody>{rows.map(t => <tr key={t.id}><td>{t.transactionDate.slice(0, 10)}</td><td>{t.stock?.symbol || 'Cash'}</td><td>{t.type}</td><td>{hidden ? '•••' : Number(t.quantity)}</td><td><Value value={t.price} currency={currency}/></td><td>{['BUY', 'SELL'].includes(t.type) ? '—' : <Value value={t.amount} currency={currency}/>}</td><td><Value value={t.fees} currency={currency}/></td>{edit && <td><button className="secondary" onClick={() => edit(t)}>Edit</button> <button className="secondary" onClick={() => remove?.(t)}>Delete</button></td>}</tr>)}</tbody></table>{!rows.length && <EmptyState title="No transactions" description="Record a deposit or investment to get started."/>}</div>;
}
