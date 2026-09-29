const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
// Compile local TypeScript for Node without introducing a test dependency.
for (const extension of ['.ts', '.tsx']) {
  require.extensions[extension] = (module, filename) => {
    const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true}
    });
    module._compile(compiled.outputText, filename);
  };
}
const {stocks, current, invested, gain, fx, percent, money} = require('../lib/portfolio.ts');
const {Money, PrivacyContext} = require('../components/common/Financial.tsx');
const Summary = require('../components/portfolio/PortfolioSummary.tsx').default;
const Holdings = require('../components/portfolio/HoldingsTable.tsx').default;
const apple = stocks.find(s => s.symbol === 'AAPL');
assert.equal(current(apple), 1800);
assert.equal(invested(apple), 1688);
assert.equal(gain(apple), 112);
assert.equal(current(apple) * fx(apple), 150156);
assert.equal(percent(10, 0), 0);
assert.equal(money(142443.97), '₹1,42,443.97');
const render = (node, hidden) => renderToStaticMarkup(React.createElement(PrivacyContext.Provider, {value:hidden}, node));
const total = stocks.reduce((a,s) => a + current(s)*fx(s),0);
const summary = React.createElement(Summary,{holdings:stocks,hidden:false,toggle:()=>{}});
assert.ok(render(summary,false).includes(money(total)));
assert.ok(!render(summary,true).includes(money(total)));
assert.ok(render(React.createElement(Money,{value:123456,currency:'USD'}),true).includes('$ ••••••'));
const table = React.createElement(Holdings,{holdings:stocks,portfolios:['My Portfolio'],open:()=>{},add:()=>{}});
const visible = render(table,false), hidden = render(table,true);
assert.ok(visible.includes('$1,800.00'));
assert.ok(!hidden.includes('$1,800.00'));
assert.ok(!hidden.includes('₹1,510.40'));
assert.ok(hidden.includes('disabled=""'));
const empty = React.createElement(Holdings,{holdings:[],portfolios:['My Portfolio'],open:()=>{},add:()=>{}});
assert.ok(render(empty,false).includes('No investments yet'));
console.log('Passed: currency conversion, returns, INR formatting, summary totals, privacy masking, export privacy guard, and empty holdings.');
