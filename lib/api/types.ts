// Requests verified against docs/backend-openapi.json; response fields against backend services.
export type Currency = 'INR' | 'USD';
export type Decimal = number | string;
export type TransactionType = 'BUY' | 'SELL' | 'DIVIDEND' | 'DEPOSIT' | 'WITHDRAWAL';
export interface User { id: string; name: string; email: string; baseCurrency: Currency }
export interface Portfolio { id: string; name: string; description: string | null; baseCurrency: Currency }
export interface Stock { id: string; symbol: string; name: string; currency: Currency; exchange: string; sector: string; assetType: string }
export interface Quote { price: number; changePercentage: number; previousClose: number; updatedAt: string }
export interface WatchStock extends Stock { quote: Quote }
export interface Holding { stockId: string; stock: Stock; quantity: number; averagePrice: number; currentPrice: number; investedAmount: number; currentValue: number; unrealizedPnL: number; unrealizedPnLPercentage: number | null; realizedPnL: number; dividends: number; dayPnL: number; allocationPercentage: number }
export interface Summary { portfolioValue: number; securitiesValue: number; investedAmount: number; netContributions: number; totalPnL: number; totalPnLPercentage: number | null; todayPnL: number; todayPnLPercentage: number | null; cashBalance: number; holdingsCount: number; currency: Currency }
export interface Transaction { id: string; stockId: string | null; stock: Stock | null; type: TransactionType; quantity: Decimal; price: Decimal; fees: Decimal; amount: Decimal; transactionDate: string; notes: string | null }
export interface TransactionBody { type: TransactionType; stockId?: string; quantity?: number; price?: number; amount?: number; fees: number; transactionDate: string; notes?: string }
export interface Paginated<T> { data: T[]; pagination: { page: number; limit: number; total: number; totalPages: number } }
export interface PerformancePoint { date: string; portfolioValue: number; investedAmount: number; returnPercentage: number | null }
export interface Comparison { portfolioPerformance: PerformancePoint[]; benchmarkPerformance: { date: string; price: number; returnPercentage: number }[] }
export interface Allocation { type?: string; sector?: string; value: number; percentage: number }
export interface Dashboard { summary: Summary; holdings: Holding[]; performance: PerformancePoint[]; assetAllocation: Allocation[]; sectorAllocation: Allocation[]; topMovers: Holding[]; recentTransactions: Transaction[] }
export interface Analytics { absoluteReturn: number | null; CAGR: number | null; XIRR: number | null; volatility: number | null; SharpeRatio: number | null; maximumDrawdown: number | null; beta: number | null }
export interface Monthly { year: number; month: number; return: number | null }
export interface Contribution { symbol: string; contribution: number; contributionPercentage: number | null }
export interface Dividends { totalDividend: number; currentYearDividend: number; monthly: { month: number; amount: number }[]; dividendHistory: Transaction[] }
export interface Watchlist { id: string; name: string }
export interface Alert { id: string; stockId: string; stock: Stock; condition: 'ABOVE' | 'BELOW'; targetPrice: Decimal; status: 'ACTIVE' | 'DISABLED' | 'TRIGGERED' }
export interface Notification { id: string; message: string; createdAt: string }
export interface ImportReport { totalRows: number; validRows: number; invalidRows: number; duplicateRows: number; errors: { row: number; message: string }[] }
export interface ImportPreview extends ImportReport { importId: string; expiresAt: string }
export interface ImportStatus { id: string; status: 'PREVIEW' | 'QUEUED' | 'COMPLETED' | 'FAILED'; error: string | null; report: ImportReport }
