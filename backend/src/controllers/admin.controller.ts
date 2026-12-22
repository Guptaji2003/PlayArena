import { Request, Response } from 'express';
import { RegistrationStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../utils/asyncHandler';

export const getAdminOverviewHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    const [
      totalUsers,
      totalTournaments,
      totalTeams,
      totalActiveRegistrations,
      usersByRoleRaw,
      tournamentsByStatusRaw,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.tournament.count(),
      prisma.team.count(),
      prisma.registration.count({
        where: {
          status: {
            in: [RegistrationStatus.CONFIRMED, RegistrationStatus.PENDING],
          },
        },
      }),
      prisma.user.groupBy({
        by: ['role'],
        _count: { role: true },
      }),
      prisma.tournament.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
    ]);

    const usersByRole = Object.fromEntries(
      usersByRoleRaw.map((entry) => [entry.role, entry._count.role])
    );

    const tournamentsByStatus = Object.fromEntries(
      tournamentsByStatusRaw.map((entry) => [entry.status, entry._count.status])
    );

    res.status(200).json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalTournaments,
          totalTeams,
          totalActiveRegistrations,
          usersByRole,
          tournamentsByStatus,
        },
      },
    });
  }
);

