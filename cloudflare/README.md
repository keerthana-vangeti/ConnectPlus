# Connect+ on Cloudflare

This deployment serves the Events Room and React frontend from one Worker, with the existing Express API and persistent D1 storage. The local Node setup remains available.

From the repository root, using Node 22 or newer, run

```powershell
npm.cmd ci --prefix backend
npm.cmd ci --prefix frontend
npm.cmd ci --prefix cloudflare
npm.cmd run deploy --prefix cloudflare
```

Wrangler may open a browser for Cloudflare sign-in. The first deployment can provision the D1 database from `wrangler.jsonc`. Select the Free plan in Cloudflare if prompted. The deployment command prints the site URL.

For local development, run `npm.cmd run dev --prefix cloudflare`.

The D1 adapter stores the existing application tables as chunks and commits changes with a revision check. It is intended for a small prototype. Concurrent edits can return a retry message. The free plan has request, CPU and database limits. Optional external integrations require their respective services and have not been verified on Cloudflare.

Local checks can be run with `node --test cloudflare/d1-store.test.mjs backend/test-event-details.mjs`.
