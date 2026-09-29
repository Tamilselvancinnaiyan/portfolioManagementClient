import type { Holding, Transaction } from '../types/portfolio';
export interface Stock extends Holding {
    exchange: string;
    currency: 'INR' | 'USD';
    sector: string;
    asset: string;
    previousClose: number;
    portfolio: string;
}
export const stocks: Stock[] = [
    { id: 1, symbol: 'RELIANCE', name: 'Reliance Industries', quantity: 20, averagePrice: 1420, ltp: 1510.4, todayPnl: 240, previousClose: 1498.4, exchange: 'NSE', currency: 'INR', sector: 'Energy', asset: 'Indian Stocks', portfolio: 'My Portfolio' },
    { id: 2, symbol: 'TCS', name: 'Tata Consultancy Services', quantity: 10, averagePrice: 3200, ltp: 3450, todayPnl: 120, previousClose: 3438, exchange: 'NSE', currency: 'INR', sector: 'Technology', asset: 'Indian Stocks', portfolio: 'My Portfolio' },
    { id: 3, symbol: 'INFY', name: 'Infosys', quantity: 15, averagePrice: 1550, ltp: 1480, todayPnl: -180, previousClose: 1492, exchange: 'NSE', currency: 'INR', sector: 'Technology', asset: 'Indian Stocks', portfolio: 'My Portfolio' },
    { id: 4, symbol: 'AAPL', name: 'Apple Inc.', quantity: 8, averagePrice: 211, ltp: 225, todayPnl: 24, previousClose: 222, exchange: 'NASDAQ', currency: 'USD', sector: 'Technology', asset: 'US Stocks', portfolio: 'My Portfolio' },
    { id: 5, symbol: 'HDFCBANK', name: 'HDFC Bank', quantity: 35, averagePrice: 1580, ltp: 1692.6, todayPnl: -329, previousClose: 1702, exchange: 'NSE', currency: 'INR', sector: 'Financials', asset: 'Indian Stocks', portfolio: 'My Portfolio' },
    { id: 6, symbol: 'NIFTYBEES', name: 'Nippon India Nifty 50 ETF', quantity: 100, averagePrice: 245, ltp: 268.4, todayPnl: -180, previousClose: 270.2, exchange: 'NSE', currency: 'INR', sector: 'Diversified', asset: 'ETF', portfolio: 'My Portfolio' },
    { id: 7, symbol: 'ITC', name: 'ITC Limited', quantity: 80, averagePrice: 430, ltp: 462.75, todayPnl: 220, previousClose: 460, exchange: 'NSE', currency: 'INR', sector: 'Consumer', asset: 'Indian Stocks', portfolio: 'My Portfolio' },
    { id: 8, symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical', quantity: 20, averagePrice: 1680, ltp: 1764.2, todayPnl: 184, previousClose: 1755, exchange: 'NSE', currency: 'INR', sector: 'Healthcare', asset: 'Indian Stocks', portfolio: 'My Portfolio' },
];
export const initialTransactions: Transaction[] = [{ id: 1, date: '2026-09-23', symbol: 'RELIANCE', type: 'BUY', quantity: 10, price: 1420, fees: 20 }, { id: 2, date: '2026-09-18', symbol: 'TCS', type: 'SELL', quantity: 5, price: 3400, fees: 15 }, { id: 3, date: '2026-09-12', symbol: 'INFY', type: 'DIVIDEND', quantity: 15, price: 18, fees: 0 }];
export const fx = (stock: Stock) => stock.currency === 'USD' ? 83.42 : 1;
export const current = (s: Stock) => s.quantity * s.ltp;
export const invested = (s: Stock) => s.quantity * s.averagePrice;
export const gain = (s: Stock) => current(s) - invested(s);
export const percent = (value: number, base: number) => base ? value / base * 100 : 0;
export function money(value: number, currency = 'INR') { return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value); }
