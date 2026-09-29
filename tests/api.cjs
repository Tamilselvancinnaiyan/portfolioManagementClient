const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, filename);
const { authenticatedRequest, createSession, getSession, removeSession } = require('../lib/api/session.ts');
const { api, ApiError } = require('../lib/api/client.ts');
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
test('concurrent expired requests rotate once and all retry using the new token', async () => {
    let refreshes = 0, retries = 0;
    global.fetch = async (url, init) => {
        if (url.endsWith('/auth/refresh')) { refreshes++; await new Promise(r => setTimeout(r, 20)); return json({ success: true, data: { accessToken: 'new', refreshToken: 'rotated' } }); }
        if (init.headers.Authorization === 'Bearer old') return json({ success: false }, 401);
        retries++; return json({ success: true });
    };
    const session = { tokens: { accessToken: 'old', refreshToken: 'once' }, expiresAt: Date.now() + 1000, revoked: false };
    const results = await Promise.all(Array.from({ length: 10 }, () => authenticatedRequest(session, '/portfolios')));
    assert.equal(refreshes, 1); assert.equal(retries, 10); assert.ok(results.every(r => r.ok)); assert.equal(session.tokens.refreshToken, 'rotated');
});
test('failed refresh revokes session and does not retry indefinitely', async () => {
    let calls = 0;
    global.fetch = async () => { calls++; return json({ success: false }, 401); };
    const session = { tokens: { accessToken: 'old', refreshToken: 'bad' }, expiresAt: Date.now() + 1000, revoked: false };
    assert.equal((await authenticatedRequest(session, '/portfolios')).status, 401);
    assert.equal(calls, 2); assert.equal(session.revoked, true);
});
test('retry rejected by auth stops after one rotation', async () => {
    let calls = 0;
    global.fetch = async url => { calls++; return url.endsWith('/auth/refresh') ? json({ success: true, data: { accessToken: 'new', refreshToken: 'rotated' } }) : json({}, 401); };
    const session = { tokens: { accessToken: 'old', refreshToken: 'once' }, expiresAt: Date.now() + 1000, revoked: false };
    await authenticatedRequest(session, '/portfolios'); assert.equal(calls, 3); assert.equal(session.revoked, true);
});
test('logout during rotation prevents a request retry', async () => {
    let resolveRefresh, requests = 0;
    const id = createSession({ accessToken: 'old', refreshToken: 'once' }), session = getSession(id);
    global.fetch = async url => { if (url.endsWith('/auth/refresh')) return new Promise(resolve => resolveRefresh = resolve); requests++; return json({}, 401); };
    const pending = authenticatedRequest(session, '/portfolios');
    while (!resolveRefresh) await new Promise(r => setImmediate(r));
    removeSession(id); resolveRefresh(json({ success: true, data: { accessToken: 'new', refreshToken: 'rotated' } }));
    await pending; assert.equal(requests, 1); assert.equal(getSession(id), undefined);
});
test('client unwraps pagination and preserves decimal strings', async () => {
    global.fetch = async () => json({ success: true, data: { data: [{ amount: '12.34567890' }], pagination: { total: 1 } } });
    const result = await api('/transactions'); assert.equal(result.data[0].amount, '12.34567890'); assert.equal(result.pagination.total, 1);
});
test('client surfaces backend message arrays and business codes', async () => {
    global.fetch = async () => json({ success: false, message: ['Insufficient shares', 'Check date'], errorCode: 'INSUFFICIENT_QUANTITY' }, 400);
    await assert.rejects(api('/transactions'), e => e instanceof ApiError && e.message === 'Insufficient shares\nCheck date' && e.errorCode === 'INSUFFICIENT_QUANTITY');
});
test('connected displays use backend totals, preserve UTC dates and show null as insufficient data', () => {
    require.extensions['.tsx'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, filename);
    const React = require('react'); const { renderToStaticMarkup } = require('react-dom/server');
    const { Percent, TransactionsTable } = require('../components/integration/Common.tsx');
    const { SummaryCards } = require('../components/integration/PortfolioViews.tsx');
    assert.equal(renderToStaticMarkup(React.createElement(Percent, { value: null })), '<span>Insufficient data</span>');
    const summary = { portfolioValue: 1234, securitiesValue: 987, investedAmount: 555, cashBalance: -12, netContributions: 400, todayPnL: 27, todayPnLPercentage: null, totalPnL: 34, totalPnLPercentage: 8.5, currency: 'USD' };
    const rendered = renderToStaticMarkup(React.createElement(SummaryCards, { dashboard: { summary }, hidden: false, toggle: () => {} }));
    assert.ok(rendered.includes('$1,234.00')); assert.ok(rendered.includes('$555.00')); assert.ok(rendered.includes('missing manually recorded deposits'));
    const transaction = { id: 'one', stock: null, type: 'DEPOSIT', quantity: '0', price: '0', amount: '12.50', fees: '0.00', transactionDate: '2026-09-01T00:00:00.000Z' };
    const table = renderToStaticMarkup(React.createElement(TransactionsTable, { rows: [transaction], currency: 'USD' }));
    assert.ok(table.includes('2026-09-01')); assert.ok(table.includes('$12.50'));
});
