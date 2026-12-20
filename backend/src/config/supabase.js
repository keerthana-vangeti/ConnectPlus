import { createClient } from '@supabase/supabase-js';
import { config } from './env.js';

export const supabaseAdmin =
  config.dataMode === 'supabase'
    ? createClient(config.supabaseUrl, config.supabaseServiceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

export const supabaseAnon =
  config.supabaseUrl && config.supabaseAnonKey
    ? createClient(config.supabaseUrl, config.supabaseAnonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;
