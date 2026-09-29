// Real HTTP integration: creates an isolated account and removes active test resources.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const origin = process.env.TEST_FRONTEND_ORIGIN || 'http://localhost:3002';
let cookie = '';
async function request(path, method = 'GET', body, expected = 200) {
    const multipart = body instanceof FormData;
    const r = await fetch(origin + '/api/vestora' + path, { method, headers: { Origin: origin, Cookie: cookie, ...(body && !multipart ? { 'Content-Type': 'application/json' } : {}) }, body: body ? multipart ? body : JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const envelope = await r.json();
    assert.equal(r.status, expected, JSON.stringify(envelope));
    if (expected < 400) assert.equal(envelope.success, true);
    return envelope.data ?? envelope;
}
test('protected session, portfolios, ledger, analytics, watchlists, alerts and CSV lifecycle', { timeout: 90000 }, async () => {
    await request('/portfolios', 'GET', undefined, 401);
    const credentials = { email: `frontend-test-${Date.now()}@example.com`, password: 'FrontendIntegration123!' };
    const auth = await request('/auth/register', 'POST', { ...credentials, name: 'Frontend integration test', baseCurrency: 'INR' });
    assert.equal(auth.authenticated, true); assert.ok(!('accessToken' in auth));
    assert.ok(cookie.includes('vestora-session='));
    const user = await request('/auth/me'); assert.equal(user.email, credentials.email);
    // Exercise the actual backend's single-use refresh tokens with the server helper.
    const fs = require('node:fs'), ts = require('typescript');
    require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
    const { authenticatedRequest } = require('../lib/api/session.ts');
    const backend = process.env.VESTORA_API_ORIGIN || 'http://localhost:3001';
    const tokens = (await (await fetch(backend + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials) })).json()).data;
    const session = { tokens: { ...tokens, accessToken: 'expired-access-token' }, expiresAt: Date.now() + 10000, revoked: false };
    const refreshed = await Promise.all(Array.from({ length: 5 }, () => authenticatedRequest(session, '/auth/me')));
    assert.ok(refreshed.every(r => r.ok)); assert.notEqual(session.tokens.refreshToken, tokens.refreshToken);
    await fetch(backend + '/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: session.tokens.refreshToken }) });
    const p = await request('/portfolios', 'POST', { name: 'Integration INR', baseCurrency: 'INR' }, 201);
    const usd = await request('/portfolios', 'POST', { name: 'Integration USD', baseCurrency: 'USD' }, 201);
    let watch, alert;
    try {
        const stocks = await request('/stocks?limit=100');
        const stock = stocks.data.find(s => s.currency === 'INR');
        const foreign = stocks.data.find(s => s.currency === 'USD');
        const date = new Date().toISOString().slice(0, 10);
        await request(`/portfolios/${p.id}`, 'PATCH', { name: 'Updated portfolio' });
        const dep = await request(`/portfolios/${p.id}/transactions`, 'POST', { type: 'DEPOSIT', amount: 100000, transactionDate: date }, 201);
        const buy = await request(`/portfolios/${p.id}/transactions`, 'POST', { type: 'BUY', stockId: stock.id, quantity: 10, price: 100, fees: 1, transactionDate: date }, 201);
        assert.equal(typeof buy.quantity, 'string');
        await request(`/transactions/${buy.id}`, 'PATCH', { quantity: 12 });
        const bad = await request(`/portfolios/${p.id}/transactions`, 'POST', { type: 'SELL', stockId: stock.id, quantity: 100, price: 100, transactionDate: date }, 400);
        assert.equal(bad.errorCode, 'INSUFFICIENT_QUANTITY');
        const mismatch = await request(`/portfolios/${p.id}/transactions`, 'POST', { type: 'BUY', stockId: foreign.id, quantity: 1, price: 100, transactionDate: date }, 400);
        assert.equal(mismatch.errorCode, 'CURRENCY_MISMATCH');
        for (const body of [{ type: 'SELL', stockId: stock.id, quantity: 2, price: 110 }, { type: 'DIVIDEND', stockId: stock.id, amount: 20 }, { type: 'WITHDRAWAL', amount: 50 }]) await request(`/portfolios/${p.id}/transactions`, 'POST', { ...body, transactionDate: date }, 201);
        const full = await request(`/portfolios/${p.id}/dashboard`), empty = await request(`/portfolios/${usd.id}/dashboard`);
        assert.equal(full.holdings[0].quantity, 10); assert.equal(empty.summary.holdingsCount, 0); assert.equal(empty.summary.currency, 'USD');
        const page = await request(`/portfolios/${p.id}/transactions?type=BUY&page=1&limit=1&sort=asc`); assert.equal(page.data.length, 1); assert.equal(page.pagination.total, 1);
        assert.equal(page.data[0].transactionDate.slice(0, 10), date);
        for (const endpoint of ['holdings', 'analytics', 'analytics/monthly-returns', 'analytics/contribution', 'dividends', 'performance?period=1M&benchmark=NIFTY50']) await request(`/portfolios/${p.id}/${endpoint}`);
        const noData = await request(`/portfolios/${usd.id}/analytics`); assert.equal(noData.XIRR, null);
        watch = await request('/watchlists', 'POST', { name: 'Integration' }, 201);
        await request(`/watchlists/${watch.id}/stocks`, 'POST', { stockId: stock.id }, 201);
        assert.equal((await request(`/watchlists/${watch.id}/stocks`))[0].symbol, stock.symbol);
        await request(`/watchlists/${watch.id}`, 'PATCH', { name: 'Renamed' });
        await request(`/watchlists/${watch.id}/stocks/${stock.id}`, 'DELETE');
        alert = await request('/alerts', 'POST', { stockId: stock.id, condition: 'ABOVE', targetPrice: 9999999 }, 201);
        await request(`/alerts/${alert.id}`, 'PATCH', { status: 'DISABLED', targetPrice: 9999998 });
        await request('/notifications');
        const csv = `date,symbol,type,quantity,price,fees\n${date},${stock.symbol},BUY,1,123,0\n${date},${stock.symbol},BUY,1,123,0\n1990-01-01,INVALID,BUY,1,1,0\n`;
        const form = new FormData(); form.set('file', new Blob([csv], { type: 'text/csv' }), 'test.csv');
        const preview = await request(`/portfolios/${p.id}/import/preview`, 'POST', form, 201);
        assert.equal(preview.validRows, 1); assert.equal(preview.duplicateRows, 1); assert.equal(preview.invalidRows, 1);
        await request(`/portfolios/${p.id}/import/confirm`, 'POST', { importId: preview.importId }, 202);
        let status;
        for (let i = 0; i < 8; i++) { status = await request(`/portfolios/${p.id}/import/${preview.importId}`); if (status.status !== 'QUEUED') break; await new Promise(r => setTimeout(r, 8000)); }
        assert.equal(status.status, 'COMPLETED', status.error);
        assert.equal((await request(`/portfolios/${p.id}/holdings`))[0].quantity, 11);
        await request(`/transactions/${dep.id}`, 'DELETE');
        const brokenOrigin = await fetch(origin + '/api/vestora/portfolios', { method: 'POST', headers: { Origin: 'https://untrusted.example', Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Rejected', baseCurrency: 'INR' }) });
        assert.equal(brokenOrigin.status, 403);
        await request('/auth/refresh', 'POST', {}, 404);
    } finally {
        if (watch) await request(`/watchlists/${watch.id}`, 'DELETE');
        if (alert) await request(`/alerts/${alert.id}`, 'DELETE');
        await request(`/portfolios/${p.id}`, 'DELETE'); await request(`/portfolios/${usd.id}`, 'DELETE');
    }
    await request('/auth/logout', 'POST', {}); await request('/auth/me', 'GET', undefined, 401);
    await request('/auth/login', 'POST', credentials); await request('/auth/me'); await request('/auth/logout', 'POST', {});
});
