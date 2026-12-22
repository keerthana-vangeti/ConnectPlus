# Render deployment

For the Node web service, use `npm ci --prefix backend` as the build command and `npm start` as the start command from the repository root. Render supplies `PORT`.

## Event storage

Without `DATABASE_URL`, the Node app uses the local demo JSON store. Render's filesystem is temporary, so changes can disappear on restart or redeploy.

For persistent storage, provide a PostgreSQL connection URL as `DATABASE_URL` in the service environment. The app creates its state table and seeds it on first startup. Existing local JSON data is not automatically transferred.

To import a backup into a new, empty database **before** starting the service, run the following with `DATABASE_URL` already set in the local environment.

```text
node backend/scripts/import-local-store.mjs path/to/store.json
```

The import refuses to overwrite existing application data. Keep a backup of the original file. The PostgreSQL adapter is intended for this prototype and stores application state as a single JSON document. Concurrent writes can return a retry response.

Render's free PostgreSQL databases expire after 30 days. Check the current [Render free plan limits](https://render.com/docs/free) before choosing a database for long-term use.

## Deploying changes

Check the service's **Deploys** page for the expected commit. Linked Git-provider services can auto-deploy on commits to the selected branch. Services created from a public Git URL require manual deployment. See [Render deployment documentation](https://render.com/docs/deploys).
