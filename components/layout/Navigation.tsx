'use client';
import { Bell, ChartNoAxesCombined, CircleHelp, Compass, House, Search, Settings, Star, Wallet, ArrowLeftRight } from 'lucide-react';
export type Page = 'Overview' | 'Holdings' | 'Performance' | 'Analytics' | 'Transactions' | 'Watchlist' | 'Explore' | 'Dividends' | 'Settings' | 'Alerts';
export function Navigation({ page, navigate, search, notify, help, initials = 'V' }: {
    initials?: string;
    page: Page;
    navigate: (p: Page) => void;
    search: () => void;
    notify: () => void;
    help: () => void;
}) {
    const portfolio = ['Overview', 'Holdings', 'Performance'].includes(page);
    const rail = [['Home', House, 'Overview'], ['Portfolio', Wallet, 'Holdings'], ['Markets', Compass, 'Explore'], ['Watchlist', Star, 'Watchlist'], ['Analytics', ChartNoAxesCombined, 'Analytics'], ['Activity', ArrowLeftRight, 'Transactions']] as const;
    return <><aside className="rail"><button className="brand-mark" onClick={() => navigate('Holdings')} aria-label="Vestora home">v<span>·</span></button><nav>{rail.map(([label, Icon, target]) => <button key={label} title={label} aria-label={label} className={(label === 'Portfolio' ? portfolio : page === target && label !== 'Home') ? 'active' : ''} onClick={() => navigate(target)}><Icon size={19}/><span>{label}</span></button>)}</nav><div className="rail-bottom"><button aria-label="Settings" title="Settings" onClick={() => navigate('Settings')}><Settings size={19}/></button><button aria-label="Help" title="Help" onClick={help}><CircleHelp size={19}/></button><button className="avatar" aria-label="Your account" onClick={() => navigate('Settings')}>{initials}</button></div></aside><header className="top-nav"><button className="wordmark" onClick={() => navigate('Holdings')}>vestora<span>·</span></button><nav>{(['Explore', 'My Portfolio', 'Positions', 'Transactions', 'Watchlist', 'Analytics', 'Dividends'] as const).map(label => { const target: Page = label === 'My Portfolio' ? 'Holdings' : label === 'Positions' ? 'Overview' : label; return <button key={label} className={(label === 'My Portfolio' ? portfolio : page === target && label !== 'Positions') ? 'selected' : ''} onClick={() => navigate(target)}>{label}</button>; })}</nav><div className="top-right"><button className="search-trigger" aria-label="Search stocks" onClick={search}><Search size={17}/><span>Search</span><kbd>⌘ K</kbd></button><button className="icon-button" onClick={notify} aria-label="Notifications"><Bell size={18}/></button><button className="avatar" aria-label="Account settings" onClick={() => navigate('Settings')}>{initials}</button></div></header><div className="ticker" aria-label="Static mock market snapshot"><span className="ticker-note">MOCK SNAPSHOT</span>{[['NIFTY 50', '25,420.30', '-1.64'], ['SENSEX', '82,580.54', '-1.67'], ['NASDAQ', '21,420.18', '1.21'], ['S&P 500', '6,820.42', '0.48']].map(([name, price, change]) => <div key={name}><b>{name}</b><span>{price}</span><span className={+change > 0 ? 'positive' : 'negative'}>{+change > 0 ? '▲' : '▼'} {Math.abs(+change).toFixed(2)}%</span></div>)}<span className="ticker-note">DEMO MARKET DATA</span></div></>;
}
export function PortfolioTabs({ page, navigate }: {
    page: Page;
    navigate: (p: Page) => void;
}) { return <nav className="portfolio-tabs" aria-label="Portfolio sections">{(['Overview', 'Holdings', 'Performance', 'Analytics', 'Transactions'] as Page[]).map(p => <button key={p} aria-current={page === p ? 'page' : undefined} className={page === p ? 'selected' : ''} onClick={() => navigate(p)}>{p}</button>)}</nav>; }
