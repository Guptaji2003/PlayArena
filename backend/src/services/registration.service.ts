import { Prisma, RegistrationStatus, RegistrationType, Role, TournamentStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/appError';

export interface RegisterTournamentInput {
  teamId?: string;
  registrationType?: RegistrationType;
}

export interface ListRegistrationsQuery {
  page: number;
  limit: number;
  status?: RegistrationStatus;
}

const activeRegistrationStatuses: RegistrationStatus[] = [
  RegistrationStatus.CONFIRMED,
  RegistrationStatus.PENDING,
];

const nonCancelledActiveStatuses: RegistrationStatus[] = [
  RegistrationStatus.CONFIRMED,
  RegistrationStatus.PENDING,
  RegistrationStatus.WAITLISTED,
];

const registrationInclude = {
  tournament: {
    select: {
      id: true,
      name: true,
      sport: true,
      format: true,
      registrationType: true,
      maxParticipants: true,
      registrationStartDate: true,
      registrationEndDate: true,
      startDate: true,
      endDate: true,
      venue: true,
      status: true,
      organizerId: true,
    },
  },
  player: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  },
  team: {
    select: {
      id: true,
      name: true,
      description: true,
      captainId: true,
      captain: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      members: {
        include: {
          player: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  },
} as const;

export async function registerForTournament(
  tournamentId: string,
  playerId: string,
  input: RegisterTournamentInput
) {
  return prisma.$transaction(async (tx) => {
    // Lock tournament row to serialize concurrent capacity and duplicate checks
    await tx.$queryRaw`SELECT id FROM "tournaments" WHERE id = ${tournamentId} FOR UPDATE`;

    const tournament = await tx.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new AppError(404, 'Tournament not found.', 'TOURNAMENT_NOT_FOUND');
    }

    if (tournament.status !== TournamentStatus.PUBLISHED) {
      throw new AppError(
        409,
        `Registrations are only accepted for PUBLISHED tournaments. Current status: ${tournament.status}.`,
        'TOURNAMENT_NOT_PUBLISHED'
      );
    }

    const now = new Date();
    if (now < tournament.registrationStartDate || now > tournament.registrationEndDate) {
      throw new AppError(
        400,
        'Tournament registration is not currently open within the registration window.',
        'REGISTRATION_WINDOW_CLOSED'
      );
    }

    if (
      input.registrationType !== undefined &&
      input.registrationType !== tournament.registrationType
    ) {
      throw new AppError(
        400,
        `Registration type must match tournament registration type (${tournament.registrationType}).`,
        'REGISTRATION_TYPE_MISMATCH'
      );
    }

    const activeCount = await tx.registration.count({
      where: {
        tournamentId,
        status: { in: activeRegistrationStatuses },
      },
    });

    if (activeCount >= tournament.maxParticipants) {
      throw new AppError(
        409,
        'Tournament has reached its maximum participant capacity.',
        'TOURNAMENT_CAPACITY_FULL'
      );
    }

    if (tournament.registrationType === RegistrationType.INDIVIDUAL) {
      if (input.teamId) {
        throw new AppError(
          400,
          'Individual tournaments do not accept team registrations.',
          'REGISTRATION_TYPE_MISMATCH'
        );
      }

      const existingActive = await tx.registration.findFirst({
        where: {
          tournamentId,
          status: { in: nonCancelledActiveStatuses },
          OR: [
            { playerId },
            {
              team: {
                OR: [
                  { captainId: playerId },
                  { members: { some: { playerId } } },
                ],
              },
            },
          ],
        },
        select: { id: true },
      });

      if (existingActive) {
        throw new AppError(
          409,
          'You already have an active registration in this tournament.',
          'DUPLICATE_REGISTRATION'
        );
      }

      return tx.registration.create({
        data: {
          tournamentId,
          playerId,
          teamId: null,
          registrationType: RegistrationType.INDIVIDUAL,
          status: RegistrationStatus.CONFIRMED,
        },
        include: registrationInclude,
      });
    }

    // TEAM registration
    if (!input.teamId) {
      throw new AppError(
        400,
        'teamId is required to register for a team tournament.',
        'TEAM_ID_REQUIRED'
      );
    }

    const team = await tx.team.findUnique({
      where: { id: input.teamId },
      include: {
        members: {
          select: { playerId: true },
        },
      },
    });

    if (!team) {
      throw new AppError(404, 'Team not found.', 'TEAM_NOT_FOUND');
    }

    if (team.captainId !== playerId) {
      throw new AppError(
        403,
        'Only the team captain can register this team for a tournament.',
        'FORBIDDEN'
      );
    }

    const existingTeamRegistration = await tx.registration.findFirst({
      where: {
        tournamentId,
        teamId: team.id,
        status: { in: nonCancelledActiveStatuses },
      },
      select: { id: true },
    });

    if (existingTeamRegistration) {
      throw new AppError(
        409,
        'This team already has an active registration in this tournament.',
        'DUPLICATE_REGISTRATION'
      );
    }

    const teamPlayerIds = Array.from(
      new Set([team.captainId, ...team.members.map((m) => m.playerId)])
    );

    const conflictingMemberRegistration = await tx.registration.findFirst({
      where: {
        tournamentId,
        status: { in: nonCancelledActiveStatuses },
        OR: [
          { playerId: { in: teamPlayerIds } },
          {
            team: {
              OR: [
                { captainId: { in: teamPlayerIds } },
                { members: { some: { playerId: { in: teamPlayerIds } } } },
              ],
            },
          },
        ],
      },
      select: { id: true },
    });

    if (conflictingMemberRegistration) {
      throw new AppError(
        409,
        'One or more members of this team already have an active registration in this tournament.',
        'CONFLICTING_REGISTRATION'
      );
    }

    return tx.registration.create({
      data: {
        tournamentId,
        playerId: null,
        teamId: team.id,
        registrationType: RegistrationType.TEAM,
        status: RegistrationStatus.CONFIRMED,
      },
      include: registrationInclude,
    });
  });
}

export async function listTournamentRegistrations(
  tournamentId: string,
  requester: { id: string; role: Role },
  query: ListRegistrationsQuery
) {
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    select: { id: true, organizerId: true },
  });

  if (!tournament) {
    throw new AppError(404, 'Tournament not found.', 'TOURNAMENT_NOT_FOUND');
  }

  if (requester.role !== Role.ADMIN && tournament.organizerId !== requester.id) {
    throw new AppError(
      403,
      'You do not have permission to view registrations for this tournament.',
      'FORBIDDEN'
    );
  }

  const where: Prisma.RegistrationWhereInput = {
    tournamentId,
    ...(query.status ? { status: query.status } : {}),
  };

  const skip = (query.page - 1) * query.limit;

  const [registrations, total] = await Promise.all([
    prisma.registration.findMany({
      where,
      include: registrationInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
    }),
    prisma.registration.count({ where }),
  ]);

  return {
    registrations,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function listMyRegistrations(
  userId: string,
  query: ListRegistrationsQuery
) {
  const where: Prisma.RegistrationWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    OR: [
      { playerId: userId },
      {
        team: {
          OR: [
            { captainId: userId },
            { members: { some: { playerId: userId } } },
          ],
        },
      },
    ],
  };

  const skip = (query.page - 1) * query.limit;

  const [registrations, total] = await Promise.all([
    prisma.registration.findMany({
      where,
      include: registrationInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
    }),
    prisma.registration.count({ where }),
  ]);

  return {
    registrations,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function getRegistrationById(
  registrationId: string,
  requester: { id: string; role: Role }
) {
  const registration = await prisma.registration.findUnique({
    where: { id: registrationId },
    include: registrationInclude,
  });

  if (!registration) {
    throw new AppError(404, 'Registration not found.', 'REGISTRATION_NOT_FOUND');
  }

  const isAuthorized =
    requester.role === Role.ADMIN ||
    registration.tournament.organizerId === requester.id ||
    registration.playerId === requester.id ||
    registration.team?.captainId === requester.id ||
    Boolean(registration.team?.members.some((m) => m.player.id === requester.id));

  if (!isAuthorized) {
    throw new AppError(
      403,
      'You do not have permission to view this registration.',
      'FORBIDDEN'
    );
  }

  return registration;
}

export async function cancelRegistration(
  registrationId: string,
  requester: { id: string; role: Role }
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.registration.findUnique({
      where: { id: registrationId },
      include: {
        tournament: {
          select: { id: true, status: true },
        },
        team: {
          select: { id: true, captainId: true },
        },
      },
    });

    if (!existing) {
      throw new AppError(404, 'Registration not found.', 'REGISTRATION_NOT_FOUND');
    }

    const isOwner =
      existing.registrationType === RegistrationType.INDIVIDUAL
        ? existing.playerId === requester.id
        : existing.team?.captainId === requester.id;

    if (requester.role !== Role.ADMIN && !isOwner) {
      throw new AppError(
        403,
        existing.registrationType === RegistrationType.TEAM
          ? 'Only the team captain can cancel a team registration.'
          : 'You do not have permission to cancel this registration.',
        'FORBIDDEN'
      );
    }

    await tx.$queryRaw`SELECT id FROM "tournaments" WHERE id = ${existing.tournamentId} FOR UPDATE`;

    if (
      existing.status === RegistrationStatus.CANCELLED ||
      existing.status === RegistrationStatus.REJECTED
    ) {
      throw new AppError(
        409,
        `Registration is already ${existing.status}.`,
        'INVALID_REGISTRATION_STATE'
      );
    }

    if (
      existing.tournament.status === TournamentStatus.COMPLETED ||
      existing.tournament.status === TournamentStatus.CANCELLED
    ) {
      throw new AppError(
        409,
        `Cannot cancel registration for a ${existing.tournament.status} tournament.`,
        'INVALID_TOURNAMENT_STATE'
      );
    }

    return tx.registration.update({
      where: { id: registrationId },
      data: { status: RegistrationStatus.CANCELLED },
      include: registrationInclude,
    });
  });
}

