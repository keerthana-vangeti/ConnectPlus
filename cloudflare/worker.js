import { handleAsNodeRequest } from 'cloudflare:node';
import { createApp } from '../backend/src/app.js';
import { createRequestStore, runWithStore, ensureCalendarSamples } from '../backend/src/services/store.js';
import { loadState, saveState } from './d1-store.js';
import seed from './seed.generated.js';

const app = createApp({ serveFiles: false });
app.listen(3000);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/') return Response.redirect(new URL('/app/', url), 302);
    if (!url.pathname.startsWith('/api/')) {
      const response = await env.ASSETS.fetch(request);
      if (response.status === 404 && url.pathname.startsWith('/react/')) {
        return env.ASSETS.fetch(new Request(new URL('/react/index.html', url), request));
      }
      return response;
    }

    try {
      const previous = await loadState(env.DB, seed);
      const data = structuredClone(previous.data);
      const store = createRequestStore(data);
      if (ensureCalendarSamples(data)) store.persist();
      const response = await runWithStore(store, () => handleAsNodeRequest(3000, request));
      if (previous.initial || store.dirty) {
        if (!await saveState(env.DB, previous, store.data)) {
          return Response.json({ success: false, error: { message: 'Data changed. Please try again.' } }, { status: 409 });
        }
      }
      return response;
    } catch (error) {
      console.error('Request failed', error?.message);
      return Response.json({ success: false, error: { message: 'Service temporarily unavailable.' } }, { status: 503 });
    }
  },
};
