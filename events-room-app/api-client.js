/*
 * Connect+ centralized API client for the Events Room + Google Calendar bridge pages.
 * Automatically uses same-origin /api/v1 when served by Express (http://localhost:5000/app/),
 * or falls back to http://localhost:5000/api/v1 when served from another port (e.g. :8000).
 */
(function () {
  const TOKEN_KEY = 'connect_plus_token';
  const USER_KEY = 'connect_plus_user';
  const DEFAULT_API =
    window.location.protocol === 'file:' ||
    window.location.port === '5173' ||
    window.location.port === '8000'
      ? 'http://localhost:5000/api/v1'
      : `${window.location.origin}/api/v1`;

  const API_BASE = (window.CONNECT_PLUS_API_URL || DEFAULT_API).replace(/\/$/, '');

  function getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || '';
    } catch {
      return '';
    }
  }

  function getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (raw) return JSON.parse(raw);
      const legacy = localStorage.getItem('mosaic_user');
      return legacy ? JSON.parse(legacy) : null;
    } catch {
      return null;
    }
  }

  function setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token || '');
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      // Mirror minimal non-sensitive fields for compatibility with the original calendar template
      localStorage.setItem(
        'mosaic_user',
        JSON.stringify({ name: user.full_name, email: user.email, role: user.role })
      );
    }
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('mosaic_user');
  }

  async function request(path, options = {}) {
    const { method = 'GET', body, auth = true } = options;
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (auth && token) {
      headers.Authorization = `Bearer ${token}`;
    }

    let res;
    try {
      res = await fetch(`${API_BASE}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      const err = new Error(
        `Cannot reach Connect+ backend at ${API_BASE}. Start it with: npm.cmd start`
      );
      err.code = 'NETWORK_ERROR';
      throw err;
    }

    const payload = await res.json().catch(() => ({
      success: false,
      error: { code: 'INVALID_JSON', message: 'Invalid response from backend.' },
    }));

    if (!res.ok || payload.success === false) {
      const err = new Error(payload?.error?.message || `Request failed (${res.status})`);
      err.code = payload?.error?.code || 'API_ERROR';
      err.status = res.status;
      throw err;
    }

    return payload.data;
  }

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[ch]);
  }

  function dateKey(dateObj) {
    return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(
      dateObj.getDate()
    ).padStart(2, '0')}`;
  }

  function normalizeBackendEventToCalendar(evt) {
    return {
      id: evt.id,
      source: 'connect_plus',
      summary: evt.title,
      location: evt.venue,
      description: evt.tagline || evt.description || '',
      category: evt.category || 'Event',
      match_score: evt.match_score ?? null,
      solo_count: evt.vibe_summary?.solo_count ?? 0,
      open_squads: evt.vibe_summary?.open_squads ?? 0,
      avg_rating: evt.avg_rating ?? null,
      feedback_count: evt.feedback_count ?? 0,
      is_post_event: Boolean(evt.is_post_event),
      start: { dateTime: evt.starts_at },
      end: { dateTime: evt.ends_at },
      raw: evt,
    };
  }

  function formatTime(isoOrDate) {
    if (!isoOrDate) return 'Time not set';
    const d = new Date(isoOrDate);
    return Number.isNaN(d.getTime())
      ? 'Time not set'
      : d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  function formatDateLong(key) {
    if (!key) return 'Selected date';
    const d = new Date(`${key}T12:00:00`);
    return Number.isNaN(d.getTime())
      ? key
      : d.toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        });
  }

  window.ConnectPlusAPI = {
    API_BASE,
    getToken,
    getUser,
    setSession,
    clearSession,
    request,
    esc,
    dateKey,
    normalizeBackendEventToCalendar,
    formatTime,
    formatDateLong,
    icsUrl: (eventId) => `${API_BASE}/calendar/events/${encodeURIComponent(eventId)}/ics`,
  };
})();
