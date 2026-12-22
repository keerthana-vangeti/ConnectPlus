import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || '').trim();

export const config = {
  port: Number(process.env.PORT) || 5000,
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  jwtSecret: process.env.JWT_SECRET || 'dev-connect-plus-local-secret-change-me',
  supabaseUrl,
  supabaseAnonKey,
  supabaseServiceKey,
  dataMode: process.env.CONNECT_STORE_MODE === 'd1' ? 'd1' : process.env.DATABASE_URL ? 'postgres' : supabaseUrl && supabaseServiceKey ? 'supabase' : 'demo',
  googleClientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
  googleClientSecret: (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
  googleRedirectUri: (process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/api/v1/calendar/google/callback').trim(),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  demoPassword: 'password123',
};
