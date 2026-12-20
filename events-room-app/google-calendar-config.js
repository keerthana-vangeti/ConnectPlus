/*
 * Google Calendar connection settings.
 * Paste your Google OAuth 2.0 Web application Client ID below.
 * Keep this file private if you add any other application-specific settings.
 */
window.GOOGLE_CALENDAR_CONFIG = {
  clientId: "PASTE_YOUR_GOOGLE_OAUTH_CLIENT_ID_HERE",
  // Read-only access to the signed-in user's primary Google Calendar.
  scope: "https://www.googleapis.com/auth/calendar.events.readonly"
};
