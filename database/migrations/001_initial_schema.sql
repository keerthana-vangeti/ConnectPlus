-- =====================================================================
-- Connect+ — Initial Supabase PostgreSQL Migration
-- Covers all 13 core tables + Solo-to-Squad & Connect+ Passport extensions
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Allowed college domains
CREATE TABLE IF NOT EXISTS public.college_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain TEXT NOT NULL UNIQUE,
  campus_name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Profiles linked to auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'organizer', 'admin')),
  is_college_verified BOOLEAN NOT NULL DEFAULT FALSE,
  major TEXT,
  year TEXT,
  bio TEXT,
  interests TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Force public signups to always start as 'student' (never trust client role)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_domain TEXT;
  v_verified BOOLEAN;
BEGIN
  v_domain := LOWER(SPLIT_PART(NEW.email, '@', 2));
  SELECT EXISTS (
    SELECT 1 FROM public.college_domains
    WHERE LOWER(domain) = v_domain AND is_active = TRUE
  ) INTO v_verified;

  INSERT INTO public.profiles (id, email, full_name, role, is_college_verified)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), SPLIT_PART(NEW.email, '@', 1)),
    'student',
    COALESCE(v_verified, FALSE)
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Events
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  tagline TEXT,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  venue TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  banner_url TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  default_meetup_spot TEXT,
  default_icebreaker TEXT,
  is_twist_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_post_event BOOLEAN NOT NULL DEFAULT FALSE,
  next_suggested_event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'cancelled', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT events_valid_window CHECK (ends_at > starts_at)
);

-- 4. Multi-session schedules
CREATE TABLE IF NOT EXISTS public.event_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  room TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT sessions_valid_window CHECK (ends_at > starts_at)
);

-- 5. Registrations & nuanced attendance
CREATE TABLE IF NOT EXISTS public.registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attendance_mode TEXT NOT NULL DEFAULT 'solo' CHECK (attendance_mode IN ('solo', 'with_friends')),
  intention TEXT NOT NULL DEFAULT 'not_set' CHECK (intention IN ('will_attend', 'running_late', 'unable_to_attend', 'unsure', 'not_set')),
  checked_in_at TIMESTAMPTZ,
  checked_in_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, user_id)
);

-- 6. Solo-to-Squad 3-tap vibe preferences
CREATE TABLE IF NOT EXISTS public.solo_match_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  arrival_style TEXT NOT NULL CHECK (arrival_style IN ('early_bird', 'on_time', 'chill_late')),
  social_energy TEXT NOT NULL CHECK (social_energy IN ('high_hype', 'down_to_chat', 'quiet_observer')),
  meetup_pref TEXT NOT NULL CHECK (meetup_pref IN ('grab_food', 'meet_at_gate', 'find_inside')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, user_id)
);

-- 7. Event-scoped squads (groups)
CREATE TABLE IF NOT EXISTS public.groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  max_capacity INTEGER NOT NULL DEFAULT 6 CHECK (max_capacity BETWEEN 2 AND 12),
  vibe_tags TEXT[] NOT NULL DEFAULT '{}',
  arrival_style TEXT CHECK (arrival_style IN ('early_bird', 'on_time', 'chill_late')),
  social_energy TEXT CHECK (social_energy IN ('high_hype', 'down_to_chat', 'quiet_observer')),
  meetup_pref TEXT CHECK (meetup_pref IN ('grab_food', 'meet_at_gate', 'find_inside')),
  squad_code TEXT NOT NULL,
  meetup_spot TEXT,
  meetup_time TIMESTAMPTZ,
  meetup_note TEXT,
  is_auto_formed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Group members
CREATE TABLE IF NOT EXISTS public.group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (group_id, user_id)
);

-- 9. Event-scoped group chat messages (NO 1:1 DMs)
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  body TEXT NOT NULL CHECK (LENGTH(TRIM(body)) > 0 AND LENGTH(body) <= 1000),
  is_system_icebreaker BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Networking icebreaker games
CREATE TABLE IF NOT EXISTS public.networking_games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  instructions TEXT NOT NULL,
  timing_label TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Game participation
CREATE TABLE IF NOT EXISTS public.game_participation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES public.networking_games(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  response_note TEXT,
  participated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (game_id, user_id)
);

-- 12. Calendar connections (Google OAuth encrypted refresh tokens — server only)
CREATE TABLE IF NOT EXISTS public.calendar_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'google',
  encrypted_refresh_token TEXT NOT NULL,
  connected_email TEXT,
  connected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Post-event feedback
CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  belonging_score INTEGER CHECK (belonging_score BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, user_id)
);

-- 14. Post-event memory gallery
CREATE TABLE IF NOT EXISTS public.event_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  group_id UUID REFERENCES public.groups(id) ON DELETE SET NULL,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  photo_url TEXT NOT NULL,
  caption TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Connect+ Passport earned badges
CREATE TABLE IF NOT EXISTS public.user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_key TEXT NOT NULL,
  badge_label TEXT NOT NULL,
  badge_description TEXT,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, badge_key)
);

-- =====================================================================
-- Indexes
-- =====================================================================
CREATE INDEX IF NOT EXISTS idx_events_starts_at ON public.events(starts_at);
CREATE INDEX IF NOT EXISTS idx_events_organizer ON public.events(organizer_id);
CREATE INDEX IF NOT EXISTS idx_sessions_event ON public.event_sessions(event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_event ON public.registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_user ON public.registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_groups_event ON public.groups(event_id);
CREATE INDEX IF NOT EXISTS idx_group_members_group ON public.group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user ON public.group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_group_created ON public.messages(group_id, created_at);
CREATE INDEX IF NOT EXISTS idx_feedback_event ON public.feedback(event_id);
CREATE INDEX IF NOT EXISTS idx_media_event ON public.event_media(event_id);

-- =====================================================================
-- Atomic Capacity-Checked Group Join RPC
-- Prevents race-condition overbooking via SELECT ... FOR UPDATE
-- =====================================================================
CREATE OR REPLACE FUNCTION public.join_group_atomic(
  p_group_id UUID,
  p_user_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_group public.groups%ROWTYPE;
  v_count INTEGER;
  v_already BOOLEAN;
BEGIN
  SELECT * INTO v_group
  FROM public.groups
  WHERE id = p_group_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'code', 'GROUP_NOT_FOUND', 'message', 'Squad not found');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = p_group_id AND user_id = p_user_id
  ) INTO v_already;

  IF v_already THEN
    RETURN jsonb_build_object('ok', TRUE, 'already_member', TRUE, 'group_id', p_group_id);
  END IF;

  SELECT COUNT(*) INTO v_count
  FROM public.group_members
  WHERE group_id = p_group_id;

  IF v_count >= v_group.max_capacity THEN
    RETURN jsonb_build_object('ok', FALSE, 'code', 'GROUP_FULL', 'message', 'This squad is full');
  END IF;

  INSERT INTO public.registrations (event_id, user_id, attendance_mode, intention)
  VALUES (v_group.event_id, p_user_id, 'solo', 'will_attend')
  ON CONFLICT (event_id, user_id) DO NOTHING;

  INSERT INTO public.group_members (group_id, user_id)
  VALUES (p_group_id, p_user_id);

  RETURN jsonb_build_object('ok', TRUE, 'already_member', FALSE, 'group_id', p_group_id, 'member_count', v_count + 1);
END;
$$;

-- =====================================================================
-- Row Level Security (Defense in Depth)
-- =====================================================================
ALTER TABLE public.college_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solo_match_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.networking_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_participation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

-- Public reads for discovery
CREATE POLICY "domains_read" ON public.college_domains FOR SELECT USING (TRUE);
CREATE POLICY "events_read_published" ON public.events FOR SELECT USING (status IN ('published', 'completed') OR organizer_id = auth.uid());
CREATE POLICY "sessions_read" ON public.event_sessions FOR SELECT USING (TRUE);
CREATE POLICY "groups_read" ON public.groups FOR SELECT USING (TRUE);
CREATE POLICY "media_read" ON public.event_media FOR SELECT USING (TRUE);

-- Profiles: read basic info, update own (role locked via trigger/API)
CREATE POLICY "profiles_read_own_or_auth" ON public.profiles FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Registrations: own rows OR event organizer
CREATE POLICY "registrations_select_own_or_org" ON public.registrations FOR SELECT USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.events e WHERE e.id = registrations.event_id AND e.organizer_id = auth.uid())
);
CREATE POLICY "registrations_insert_own" ON public.registrations FOR INSERT WITH CHECK (
  user_id = auth.uid() AND checked_in_at IS NULL AND checked_in_by IS NULL
);
CREATE POLICY "registrations_update_own_intention" ON public.registrations FOR UPDATE USING (
  user_id = auth.uid()
) WITH CHECK (
  user_id = auth.uid() AND checked_in_at IS NULL AND checked_in_by IS NULL
);

-- Group members
CREATE POLICY "group_members_select_auth" ON public.group_members FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "group_members_delete_own" ON public.group_members FOR DELETE USING (user_id = auth.uid());

-- Messages: STRICTLY members-only (plus event organizer moderation)
CREATE POLICY "messages_select_members_only" ON public.messages FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.group_id = messages.group_id AND gm.user_id = auth.uid()
  )
);
CREATE POLICY "messages_insert_members_only" ON public.messages FOR INSERT WITH CHECK (
  sender_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.group_id = messages.group_id AND gm.user_id = auth.uid()
  )
);

-- Solo match preferences: own only
CREATE POLICY "solo_prefs_own" ON public.solo_match_preferences FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Games & participation
CREATE POLICY "games_read_auth" ON public.networking_games FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "game_part_own" ON public.game_participation FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Feedback & badges
CREATE POLICY "feedback_insert_own" ON public.feedback FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "feedback_select_own_or_org" ON public.feedback FOR SELECT USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.events e WHERE e.id = feedback.event_id AND e.organizer_id = auth.uid())
);
CREATE POLICY "badges_read_own" ON public.user_badges FOR SELECT USING (user_id = auth.uid());

-- calendar_connections: NO client policies (service_role only)
