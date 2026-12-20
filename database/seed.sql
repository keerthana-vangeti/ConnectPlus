-- =====================================================================
-- Connect+ — Clearly Labeled DEMO SEED DATA
-- Run AFTER 001_initial_schema.sql in a Supabase dev project.
-- Note: User-linked rows (profiles/events/groups) require auth.users IDs,
-- so college domains are seeded immediately here; full interactive demo
-- data auto-loads automatically in the Express server's Demo Mode.
-- =====================================================================

INSERT INTO public.college_domains (domain, campus_name, is_active) VALUES
  ('campus.edu', 'Connect+ Demo University', TRUE),
  ('student.campus.edu', 'Connect+ Student Mail', TRUE),
  ('uni.edu', 'Partner Campus University', TRUE)
ON CONFLICT (domain) DO NOTHING;
