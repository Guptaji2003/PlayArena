import { Router } from 'express';
import { Role } from '@prisma/client';
import { listOrganizerTournamentsHandler } from '../controllers/tournament.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';

const router = Router();

router.get(
  '/tournaments',
  authenticate,
  authorizeRoles(Role.ORGANIZER, Role.ADMIN),
  listOrganizerTournamentsHandler
);

export default router;

