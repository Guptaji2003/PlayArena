import { Router } from 'express';
import { Role } from '@prisma/client';
import {
  cancelRegistrationHandler,
  getRegistrationHandler,
  listMyRegistrationsHandler,
} from '../controllers/registration.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/my', listMyRegistrationsHandler);
router.get('/:registrationId', getRegistrationHandler);
router.patch(
  '/:registrationId/cancel',
  authorizeRoles(Role.PLAYER, Role.ADMIN),
  cancelRegistrationHandler
);

export default router;

