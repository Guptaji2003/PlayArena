import { Router } from 'express';
import { Role } from '@prisma/client';
import { getAdminOverviewHandler } from '../controllers/admin.controller';
import { adminGetUser, adminListUsers } from '../controllers/user.controller';
import { listTournamentsHandler } from '../controllers/tournament.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate, authorizeRoles(Role.ADMIN));

router.get('/overview', getAdminOverviewHandler);
router.get('/users', adminListUsers);
router.get('/users/:userId', adminGetUser);
router.get('/tournaments', listTournamentsHandler);

export default router;

