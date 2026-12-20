import { Router } from 'express';
import { config } from '../config/env.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { store } from '../services/store.js';

import {
  getMe,
  getPassport,
  listDemoAccounts,
  login,
  loginSchema,
  signup,
  signupSchema,
  updateMe,
  updateProfileSchema,
} from '../controllers/authController.js';

import {
  addSession,
  cancelRegistration,
  checkInAttendee,
  checkInSchema,
  createEvent,
  createEventSchema,
  getAttendanceSummary,
  getEventDetail,
  getOrganizerOverview,
  intentionSchema,
  listEventAttendees,
  listEvents,
  registerForEvent,
  registerSchema,
  sessionSchema,
  updateIntention,
} from '../controllers/eventsController.js';

import {
  autoMatchAll,
  createGroup,
  createGroupSchema,
  getGroupDetail,
  joinGroup,
  leaveGroup,
  listGroups,
  listMessages,
  meetupUpdateSchema,
  messageSchema,
  sendMessage,
  soloMatch,
  soloMatchSchema,
  updateMeetupPin,
} from '../controllers/groupsController.js';

import {
  addMemory,
  createGame,
  downloadEventIcs,
  feedbackSchema,
  gameJoinSchema,
  gameSchema,
  getFeedbackSummary,
  getSchedule,
  googleCalendarStatus,
  joinGame,
  listFeedback,
  listGames,
  listMemories,
  memorySchema,
  submitFeedback,
} from '../controllers/extrasController.js';

const router = Router();

// API index (so opening /api/v1 directly returns helpful info instead of 404)
router.get('/', (_req, res) => {
  res.json({
    success: true,
    data: {
      service: 'connect-plus-api',
      version: 'v1',
      status: 'ok',
      mode: config.dataMode,
      endpoints: {
        integrated_app: '/app/',
        health: '/api/v1/health',
        demo_accounts: '/api/v1/auth/demo-accounts',
        events: '/api/v1/events',
        auth_login: 'POST /api/v1/auth/login',
        auth_signup: 'POST /api/v1/auth/signup',
        passport: '/api/v1/profiles/passport',
        schedule: '/api/v1/calendar/schedule',
        organizer_overview: '/api/v1/organizer/overview',
      },
      frontend_hint: 'Open http://localhost:5000/app/ (Events Room + Calendar) or http://localhost:5173 (React + Motion UI)',
    },
  });
});

// Health check
router.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      service: 'connect-plus-api',
      status: 'ok',
      mode: config.dataMode,
      timestamp: new Date().toISOString(),
    },
  });
});

// Demo reset utility (Demo Mode only)
router.post('/demo/reset', (_req, res) => {
  if (config.dataMode !== 'demo') {
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Reset only available in demo mode' },
    });
  }
  store.reset();
  res.json({ success: true, data: { reset: true } });
});

// 1. Auth & Profiles
router.get('/auth/demo-accounts', listDemoAccounts);
router.post('/auth/signup', validateBody(signupSchema), asyncHandler(signup));
router.post('/auth/login', validateBody(loginSchema), asyncHandler(login));
router.get('/profiles/me', requireAuth, getMe);
router.patch('/profiles/me', requireAuth, validateBody(updateProfileSchema), updateMe);
router.get('/profiles/passport', requireAuth, getPassport);

// 2. Events & Sessions
router.get('/events', optionalAuth, listEvents);
router.get('/events/:id', optionalAuth, getEventDetail);
router.post('/events', requireAuth, requireRole('organizer', 'admin'), validateBody(createEventSchema), createEvent);
router.post('/events/:id/sessions', requireAuth, requireRole('organizer', 'admin'), validateBody(sessionSchema), addSession);
router.get('/events/:id/attendees', requireAuth, listEventAttendees);

// 3. Registrations & Attendance
router.post('/events/:id/register', requireAuth, validateBody(registerSchema), registerForEvent);
router.delete('/events/:id/register', requireAuth, cancelRegistration);
router.patch('/events/:id/attendance', requireAuth, validateBody(intentionSchema), updateIntention);
router.post('/events/:id/check-in', requireAuth, requireRole('organizer', 'admin'), validateBody(checkInSchema), checkInAttendee);
router.get('/events/:id/attendance-summary', requireAuth, requireRole('organizer', 'admin'), getAttendanceSummary);
router.get('/organizer/overview', requireAuth, requireRole('organizer', 'admin'), getOrganizerOverview);

// 4. Groups, Solo-to-Squad & Meetup Pins
router.get('/events/:id/groups', optionalAuth, listGroups);
router.post('/events/:id/groups', requireAuth, validateBody(createGroupSchema), createGroup);
router.post('/events/:id/solo-match', requireAuth, validateBody(soloMatchSchema), soloMatch);
router.post('/events/:id/auto-match-all', requireAuth, requireRole('organizer', 'admin'), autoMatchAll);
router.get('/groups/:groupId', requireAuth, getGroupDetail);
router.post('/groups/:groupId/join', requireAuth, joinGroup);
router.post('/groups/:groupId/leave', requireAuth, leaveGroup);
router.patch('/groups/:groupId/meetup', requireAuth, validateBody(meetupUpdateSchema), updateMeetupPin);

// 5. Squad Chat Messages (members-only)
router.get('/groups/:groupId/messages', requireAuth, listMessages);
router.post('/groups/:groupId/messages', requireAuth, validateBody(messageSchema), sendMessage);

// 6. Networking Games
router.get('/events/:id/games', optionalAuth, listGames);
router.post('/events/:id/games', requireAuth, requireRole('organizer', 'admin'), validateBody(gameSchema), createGame);
router.post('/games/:gameId/join', requireAuth, validateBody(gameJoinSchema), joinGame);

// 7. Calendar & Smart Reminders
router.get('/calendar/schedule', requireAuth, getSchedule);
router.get('/calendar/events/:id/ics', optionalAuth, downloadEventIcs);
router.get('/calendar/google/status', requireAuth, googleCalendarStatus);

// 8. Feedback, Memories & AI Summary
router.get('/events/:id/feedback', optionalAuth, listFeedback);
router.post('/events/:id/feedback', requireAuth, validateBody(feedbackSchema), submitFeedback);
router.get('/events/:id/feedback/summary', requireAuth, requireRole('organizer', 'admin'), asyncHandler(getFeedbackSummary));
router.get('/events/:id/memories', optionalAuth, listMemories);
router.post('/events/:id/memories', requireAuth, validateBody(memorySchema), addMemory);

export default router;
