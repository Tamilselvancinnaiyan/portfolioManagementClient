export type TransactionType = 'BUY' | 'SELL' | 'DIVIDEND' | 'DEPOSIT' | 'WITHDRAWAL';
export interface Holding { id:number; symbol:string; name:string; quantity:number; averagePrice:number; ltp:number; todayPnl:number; }
export interface Transaction { id:number; date:string; symbol:string; type:TransactionType; quantity:number; price:number; fees:number; }
export interface WatchlistItem { symbol:string; name:string; price:number; change:number; market:string; }
export interface PriceAlert { id:number; symbol:string; condition:'above'|'below'; target:number; current:number; }
