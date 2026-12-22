import { Router } from 'express';
import { Role } from '@prisma/client';
import {
  addTeamMemberHandler,
  createTeamHandler,
  deleteTeamHandler,
  getTeamHandler,
  listMyTeamsHandler,
  listTeamsHandler,
  removeTeamMemberHandler,
  transferTeamCaptainHandler,
  updateTeamHandler,
} from '../controllers/team.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/my-teams', listMyTeamsHandler);
router.get('/', listTeamsHandler);
router.post('/', authorizeRoles(Role.PLAYER), createTeamHandler);
router.get('/:teamId', getTeamHandler);
router.patch('/:teamId', authorizeRoles(Role.PLAYER), updateTeamHandler);
router.delete('/:teamId', authorizeRoles(Role.PLAYER), deleteTeamHandler);
router.post('/:teamId/members', authorizeRoles(Role.PLAYER), addTeamMemberHandler);
router.delete(
  '/:teamId/members/:playerId',
  authorizeRoles(Role.PLAYER),
  removeTeamMemberHandler
);
router.patch(
  '/:teamId/transfer-captain',
  authorizeRoles(Role.PLAYER),
  transferTeamCaptainHandler
);

export default router;

