# Vestora frontend

Next.js 14 App Router, React 18, TypeScript and Recharts. Existing workspace styles and navigation are preserved. Connected screens use React component state; no additional query/state dependency is needed.

## Run

Start the backend from `../server` if it is not already running:

```sh
cd ../server
docker compose up --build -d
cd ../portfolio-client
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Demo login: `demo@vestora.app` / `VestoraDemo123!`.

`VESTORA_API_ORIGIN=http://localhost:3001` is a **server-only** Next.js environment variable. Browser requests go through `/api/vestora`; never expose tokens using `NEXT_PUBLIC_*`. Existing legacy environment variables are unused by the integrated workspace.

Production (HTTPS required for the Secure session cookie):

```sh
npm run build
npm run start
```

Local production previews also work on localhost. Restart Next.js after changing environment variables.

## Integration

- `lib/api/types.ts`: request and response contracts, including decimal strings and nullable analytics.
- `lib/api/client.ts`: typed envelope client and backend error messages.
- `lib/api/session.ts` and `app/api/vestora/[...path]/route.ts`: allowlisted backend gateway, authentication, opaque HttpOnly/SameSite session cookie, server-held bearer tokens, single-flight refresh, one retry, CSRF Origin validation and logout.
- `components/integration`: connected forms, portfolio views, market features, auth and CSV workflow.
- `lib/api/useResource.ts`: abortable component-owned resources, hiding stale responses immediately when the path or revision changes. The workspace is keyed by authenticated user and portfolio. Mutations invalidate portfolio views; logout unmounts all private state and clears pending-import metadata.
- `docs/backend-openapi.json`: snapshot of the actual `/api/docs-json` contract. Its response schemas are generic; response types were also verified against backend services, README.md and docs/API.md.

The browser never receives the access or refresh token. The gateway authenticates private requests and the backend enforces resource ownership; the frontend does not send `userId` for authorization. Requests and errors never log tokens. Backend CORS defaults to port 3000; the gateway uses server-to-server requests, so frontend ports such as 3002 do not require a CORS change. Direct browser-to-backend clients would require their origin in backend `CORS_ORIGINS`.

All five transaction types, server-side filtering/sorting/pagination, stock search, portfolio CRUD, complete holdings, dashboard (including its ten-holding preview), periods/benchmarks, dividends, analytics, monthly returns, contributions, watchlist CRUD/stocks, price-alert CRUD/status and paginated notifications are connected. Transaction type is fixed during edits; delete and recreate an entry to change its type.

CSV uploads use the backend preview, display invalid and duplicate counts plus row errors, require explicit confirmation, and poll at eight-second intervals (within the API rate limit). Polling stops at completion/failure/unmount and pauses on network errors with a retry action. Closing the drawer stops polling; reopening in the same tab resumes the saved job for that user/portfolio. Completion invalidates portfolio data.

Financial values come from the backend. No client financial calculations or FX conversion are used in connected screens. NAV includes cash; remaining cost basis and securities value are separate. Null analytics render as “Insufficient data.” Dates retain their UTC date portion. Market quotes are synthetic. The existing header ticker remains an explicitly labelled **static mock snapshot**, because there is no current index-quote API.

Original standalone demo components/utilities remain in the repository to preserve existing work; they are not used for connected portfolio calculations. The legacy test still checks these standalone components.

## Validation

```sh
npm run typecheck
npm test
npm run lint
npm run build
# In another terminal, run the built frontend for the real HTTP tests:
npm run start -- --port 3002
npm run test:integration
```

Override the test origin with `TEST_FRONTEND_ORIGIN`. Integration tests need the backend and queue worker running. They create an isolated test user and soft-delete their portfolios/watchlist, delete the test alert and revoke sessions. The test user/audit records remain because the backend has no account-delete endpoint. They never modify the demo portfolio.

Unit tests cover concurrent refresh, failed refresh, retry limits, logout during refresh, response envelopes, decimal strings and validation arrays. Real HTTP tests cover protected access, registration/login/session restoration/logout, real rotating refresh tokens under concurrent requests, portfolio CRUD/switch isolation, transaction mutations/filtering/pagination/validation, analytics, watchlists, alerts, CSRF, CSV errors/duplicates and worker completion. Browser checks cover demo sign-in, restoration and the connected workspace.

## Deployment limits

Sessions currently live in a process-local server map. Use **one persistent Next.js process**: restarting it signs users out. Before running multiple replicas or serverless functions, replace this with a shared encrypted session store and distributed per-session refresh lock. The current single-flight lock correctly coordinates concurrent requests/tabs handled by that process. No external hosting or deployment was performed.
