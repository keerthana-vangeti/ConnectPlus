import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { config } from '../config/env.js';
import { store, uid } from '../services/store.js';
import { sanitizeUser, signDemoToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

export const signupSchema = z.object({
  full_name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6).max(100),
  major: z.string().trim().max(80).optional(),
  year: z.string().trim().max(40).optional(),
  interests: z.array(z.string().trim().max(30)).max(10).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2).max(80).optional(),
  major: z.string().trim().max(80).optional(),
  year: z.string().trim().max(40).optional(),
  bio: z.string().trim().max(300).optional(),
  interests: z.array(z.string().trim().max(30)).max(12).optional(),
});

function pickAvatarColor() {
  const palette = ['#6D28D9', '#DB2777', '#0891B2', '#059669', '#EA580C', '#4F46E5'];
  return palette[Math.floor(Math.random() * palette.length)];
}

function getInitials(name = 'CP') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function listDemoAccounts(_req, res) {
  const allowed = ['aarav@campus.edu', 'maya@campus.edu', 'priya.org@campus.edu'];
  const accounts = store
    .filter('profiles', (p) => allowed.includes(p.email))
    .map((p) => ({
      email: p.email,
      full_name: p.full_name,
      role: p.role,
      major: p.major,
      year: p.year,
      avatar_initials: p.avatar_initials,
      avatar_color: p.avatar_color,
      demo_story: p.demo_story || '',
    }));

  res.json({
    success: true,
    data: {
      mode: config.dataMode,
      demo_password: config.demoPassword,
      accounts,
    },
  });
}

export async function signup(req, res) {
  const { full_name, email, password, major, year, interests } = req.validated;
  const existing = store.findOne('profiles', (p) => p.email === email);
  if (existing) {
    throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
  }

  const domain = email.split('@')[1] || '';
  const isVerified = Boolean(
    store.findOne('college_domains', (d) => d.domain.toLowerCase() === domain && d.is_active)
  );

  // SECURITY: Public signup ALWAYS assigns role='student' — client payload cannot escalate role.
  const password_hash = await bcrypt.hash(password, 8);
  const profile = store.insert('profiles', {
    id: uid(),
    email,
    password_hash,
    full_name,
    avatar_initials: getInitials(full_name),
    avatar_color: pickAvatarColor(),
    role: 'student',
    is_college_verified: isVerified,
    major: major || 'Undeclared',
    year: year || '1st Year',
    bio: 'New to Connect+ — excited to find a squad!',
    interests: interests?.length ? interests : ['Live Music', 'Indie Rock', 'Coffee'],
    created_at: new Date().toISOString(),
  });

  const token = signDemoToken(profile);
  res.status(201).json({
    success: true,
    data: { token, user: sanitizeUser(profile) },
  });
}

export async function login(req, res) {
  const { email, password } = req.validated;
  const user = store.findOne('profiles', (p) => p.email === email);
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
  const ok = await bcrypt.compare(password, user.password_hash || '');
  if (!ok) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
  const token = signDemoToken(user);
  res.json({
    success: true,
    data: { token, user: sanitizeUser(user) },
  });
}

export function getMe(req, res) {
  res.json({ success: true, data: req.user });
}

export function updateMe(req, res) {
  const patch = { ...req.validated };
  if (patch.full_name) {
    patch.avatar_initials = getInitials(patch.full_name);
  }
  const updated = store.updateById('profiles', req.user.id, patch);
  res.json({ success: true, data: sanitizeUser(updated) });
}

export function getPassport(req, res) {
  const userId = req.user.id;
  const regs = store.filter('registrations', (r) => r.user_id === userId);
  const memberships = store.filter('group_members', (gm) => gm.user_id === userId);
  const myGroupIds = new Set(memberships.map((m) => m.group_id));

  // People met through shared squads
  const metMap = new Map();
  for (const gid of myGroupIds) {
    const group = store.findById('groups', gid);
    const event = group ? store.findById('events', group.event_id) : null;
    const peers = store.filter('group_members', (gm) => gm.group_id === gid && gm.user_id !== userId);
    for (const peer of peers) {
      if (metMap.has(peer.user_id)) continue;
      const profile = store.findById('profiles', peer.user_id);
      if (!profile) continue;
      metMap.set(peer.user_id, {
        id: profile.id,
        full_name: profile.full_name,
        avatar_initials: profile.avatar_initials,
        avatar_color: profile.avatar_color,
        major: profile.major,
        year: profile.year,
        shared_event: event?.title || 'Campus Event',
        squad_name: group?.name || 'Squad',
      });
    }
  }

  const eventStamps = regs.map((r) => {
    const evt = store.findById('events', r.event_id);
    const squad = store.findOne('groups', (g) => g.event_id === r.event_id && myGroupIds.has(g.id));
    return {
      event_id: r.event_id,
      title: evt?.title || 'Event',
      category: evt?.category || 'Event',
      venue: evt?.venue || '',
      starts_at: evt?.starts_at,
      attendance_mode: r.attendance_mode,
      intention: r.intention,
      checked_in: Boolean(r.checked_in_at),
      checked_in_at: r.checked_in_at,
      squad_name: squad?.name || null,
      squad_code: squad?.squad_code || null,
    };
  });

  const badges = store.filter('user_badges', (b) => b.user_id === userId);
  const soloEvents = regs.filter((r) => r.attendance_mode === 'solo').length;
  const checkedInCount = regs.filter((r) => Boolean(r.checked_in_at)).length;

  res.json({
    success: true,
    data: {
      user: req.user,
      stats: {
        events_registered: regs.length,
        events_checked_in: checkedInCount,
        solo_events: soloEvents,
        squads_joined: myGroupIds.size,
        people_met: metMap.size,
        belonging_level:
          metMap.size >= 4 ? 'Campus Connector' : myGroupIds.size >= 1 ? 'Squad Ready' : 'First Step',
      },
      badges,
      people_met: Array.from(metMap.values()),
      event_stamps: eventStamps,
    },
  });
}
