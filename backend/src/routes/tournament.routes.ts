import { Router } from 'express';
import { Role } from '@prisma/client';
import {
  cancelTournamentHandler,
  createTournamentHandler,
  getTournamentHandler,
  listTournamentsHandler,
  publishTournamentHandler,
  unpublishTournamentHandler,
  updateTournamentHandler,
} from '../controllers/tournament.controller';
import {
  listTournamentRegistrationsHandler,
  registerForTournamentHandler,
} from '../controllers/registration.controller';
import { authenticate, authorizeRoles, optionalAuthenticate } from '../middleware/auth';

const router = Router();

router.get('/', optionalAuthenticate, listTournamentsHandler);
router.post(
  '/',
  authenticate,
  authorizeRoles(Role.ORGANIZER, Role.ADMIN),
  createTournamentHandler
);
router.get('/:tournamentId', optionalAuthenticate, getTournamentHandler);
router.patch(
  '/:tournamentId',
  authenticate,
  authorizeRoles(Role.ORGANIZER, Role.ADMIN),
  updateTournamentHandler
);
router.patch(
  '/:tournamentId/publish',
  authenticate,
  authorizeRoles(Role.ORGANIZER, Role.ADMIN),
  publishTournamentHandler
);
router.patch(
  '/:tournamentId/unpublish',
  authenticate,
  authorizeRoles(Role.ORGANIZER, Role.ADMIN),
  unpublishTournamentHandler
);
router.patch(
  '/:tournamentId/cancel',
  authenticate,
  authorizeRoles(Role.ORGANIZER, Role.ADMIN),
  cancelTournamentHandler
);

// Registration endpoints scoped under /api/tournaments/:tournamentId
router.post(
  '/:tournamentId/register',
  authenticate,
  authorizeRoles(Role.PLAYER),
  registerForTournamentHandler
);
router.get(
  '/:tournamentId/registrations',
  authenticate,
  authorizeRoles(Role.ORGANIZER, Role.ADMIN),
  listTournamentRegistrationsHandler
);

export default router;

