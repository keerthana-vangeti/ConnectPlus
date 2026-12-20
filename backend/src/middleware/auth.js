import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
import { store } from '../services/store.js';
import { AppError } from './errorHandler.js';

function sanitizeUser(profile) {
  if (!profile) return null;
  const { password_hash: _ignored, ...safe } = profile;
  return safe;
}

async function resolveUserFromToken(token) {
  if (!token) return null;

  if (config.dataMode === 'supabase' && supabaseAdmin) {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) return null;
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();
    return profile ? sanitizeUser(profile) : null;
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = store.findById('profiles', payload.sub);
    return user ? sanitizeUser(user) : null;
  } catch {
    return null;
  }
}

export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    req.user = await resolveUserFromToken(token);
  } else {
    req.user = null;
  }
  next();
}

export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Missing Bearer authentication token'));
  }
  const token = header.slice(7).trim();
  const user = await resolveUserFromToken(token);
  if (!user) {
    return next(new AppError(401, 'INVALID_TOKEN', 'Session expired or invalid token'));
  }
  req.user = user;
  next();
}

export function signDemoToken(user) {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, config.jwtSecret, {
    expiresIn: '7d',
  });
}

export { sanitizeUser };
