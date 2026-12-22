import { Prisma, RegistrationStatus, Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { publicUserSelect } from './auth.service';
import { AppError } from '../utils/appError';

export interface CreateTeamInput {
  name: string;
  description?: string;
}

export interface UpdateTeamInput {
  name?: string;
  description?: string | null;
}

export interface ListTeamsQuery {
  page: number;
  limit: number;
  search?: string;
}

export interface AddTeamMemberInput {
  playerId?: string;
  email?: string;
}

const activeRegistrationStatuses: RegistrationStatus[] = [
  RegistrationStatus.CONFIRMED,
  RegistrationStatus.PENDING,
  RegistrationStatus.WAITLISTED,
];

const teamDetailsInclude = {
  captain: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  },
  members: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      player: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  },
  _count: {
    select: {
      members: true,
      registrations: {
        where: {
          status: { in: activeRegistrationStatuses },
        },
      },
    },
  },
} as const;

export async function createTeam(captainId: string, input: CreateTeamInput) {
  return prisma.$transaction(async (tx) => {
    const team = await tx.team.create({
      data: {
        name: input.name.trim(),
        description: input.description?.trim() || null,
        captainId,
      },
    });

    await tx.teamMember.create({
      data: {
        teamId: team.id,
        playerId: captainId,
      },
    });

    return tx.team.findUniqueOrThrow({
      where: { id: team.id },
      include: teamDetailsInclude,
    });
  });
}

export async function listTeams(query: ListTeamsQuery) {
  const where: Prisma.TeamWhereInput = {};

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [teams, total] = await Promise.all([
    prisma.team.findMany({
      where,
      include: teamDetailsInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
    }),
    prisma.team.count({ where }),
  ]);

  return {
    teams,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function listMyTeams(userId: string, query: ListTeamsQuery) {
  const where: Prisma.TeamWhereInput = {
    OR: [
      { captainId: userId },
      { members: { some: { playerId: userId } } },
    ],
  };

  if (query.search) {
    where.AND = [
      {
        OR: [
          { name: { contains: query.search, mode: 'insensitive' } },
          { description: { contains: query.search, mode: 'insensitive' } },
        ],
      },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [teams, total] = await Promise.all([
    prisma.team.findMany({
      where,
      include: teamDetailsInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
    }),
    prisma.team.count({ where }),
  ]);

  return {
    teams,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function getTeamById(teamId: string) {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: teamDetailsInclude,
  });

  if (!team) {
    throw new AppError(404, 'Team not found.', 'TEAM_NOT_FOUND');
  }

  return team;
}

export async function updateTeam(
  teamId: string,
  requesterId: string,
  input: UpdateTeamInput
) {
  const existing = await prisma.team.findUnique({
    where: { id: teamId },
    select: { id: true, captainId: true },
  });

  if (!existing) {
    throw new AppError(404, 'Team not found.', 'TEAM_NOT_FOUND');
  }

  if (existing.captainId !== requesterId) {
    throw new AppError(403, 'Only the team captain can update this team.', 'FORBIDDEN');
  }

  return prisma.team.update({
    where: { id: teamId },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.description !== undefined
        ? { description: input.description ? input.description.trim() : null }
        : {}),
    },
    include: teamDetailsInclude,
  });
}

export async function deleteTeam(teamId: string, requesterId: string) {
  const existing = await prisma.team.findUnique({
    where: { id: teamId },
    select: { id: true, captainId: true },
  });

  if (!existing) {
    throw new AppError(404, 'Team not found.', 'TEAM_NOT_FOUND');
  }

  if (existing.captainId !== requesterId) {
    throw new AppError(403, 'Only the team captain can delete this team.', 'FORBIDDEN');
  }

  const activeRegistration = await prisma.registration.findFirst({
    where: {
      teamId,
      status: { in: activeRegistrationStatuses },
    },
    select: { id: true, tournamentId: true },
  });

  if (activeRegistration) {
    throw new AppError(
      409,
      'Cannot delete a team with active tournament registrations. Cancel active registrations first.',
      'TEAM_HAS_ACTIVE_REGISTRATIONS'
    );
  }

  const anyRegistration = await prisma.registration.findFirst({
    where: { teamId },
    select: { id: true },
  });

  if (anyRegistration) {
    throw new AppError(
      409,
      'Cannot delete a team that has tournament registration history.',
      'TEAM_HAS_REGISTRATION_HISTORY'
    );
  }

  await prisma.team.delete({
    where: { id: teamId },
  });
}

export async function addTeamMember(
  teamId: string,
  requesterId: string,
  input: AddTeamMemberInput
) {
  return prisma.$transaction(async (tx) => {
    const team = await tx.team.findUnique({
      where: { id: teamId },
      select: { id: true, captainId: true },
    });

    if (!team) {
      throw new AppError(404, 'Team not found.', 'TEAM_NOT_FOUND');
    }

    if (team.captainId !== requesterId) {
      throw new AppError(
        403,
        'Only the team captain can add members to this team.',
        'FORBIDDEN'
      );
    }

    const targetPlayer = await tx.user.findFirst({
      where: input.playerId
        ? { id: input.playerId }
        : { email: input.email!.trim().toLowerCase() },
      select: publicUserSelect,
    });

    if (!targetPlayer) {
      throw new AppError(404, 'Target player account not found.', 'PLAYER_NOT_FOUND');
    }

    if (targetPlayer.role !== Role.PLAYER) {
      throw new AppError(
        400,
        'Only PLAYER accounts can be added as team members.',
        'INVALID_MEMBER_ROLE'
      );
    }

    const existingMembership = await tx.teamMember.findUnique({
      where: {
        teamId_playerId: {
          teamId,
          playerId: targetPlayer.id,
        },
      },
      select: { id: true },
    });

    if (existingMembership) {
      throw new AppError(
        409,
        'Player is already a member of this team.',
        'DUPLICATE_TEAM_MEMBER'
      );
    }

    // Ensure adding this member does not create conflicting tournament registrations
    const teamActiveRegistrations = await tx.registration.findMany({
      where: {
        teamId,
        status: { in: activeRegistrationStatuses },
      },
      select: { tournamentId: true },
    });

    if (teamActiveRegistrations.length > 0) {
      const tournamentIds = teamActiveRegistrations.map((r) => r.tournamentId);
      const conflictingRegistration = await tx.registration.findFirst({
        where: {
          tournamentId: { in: tournamentIds },
          status: { in: activeRegistrationStatuses },
          OR: [
            { playerId: targetPlayer.id },
            {
              team: {
                OR: [
                  { captainId: targetPlayer.id },
                  { members: { some: { playerId: targetPlayer.id } } },
                ],
              },
            },
          ],
        },
        select: { tournamentId: true },
      });

      if (conflictingRegistration) {
        throw new AppError(
          409,
          'This player already has a conflicting active registration in a tournament where this team is registered.',
          'TOURNAMENT_PARTICIPATION_CONFLICT'
        );
      }
    }

    await tx.teamMember.create({
      data: {
        teamId,
        playerId: targetPlayer.id,
      },
    });

    return tx.team.findUniqueOrThrow({
      where: { id: teamId },
      include: teamDetailsInclude,
    });
  });
}

export async function removeTeamMember(
  teamId: string,
  requesterId: string,
  playerId: string
) {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { id: true, captainId: true },
  });

  if (!team) {
    throw new AppError(404, 'Team not found.', 'TEAM_NOT_FOUND');
  }

  if (team.captainId !== requesterId) {
    throw new AppError(
      403,
      'Only the team captain can remove members from this team.',
      'FORBIDDEN'
    );
  }

  if (playerId === team.captainId) {
    throw new AppError(
      400,
      'Cannot remove the team captain. Transfer captaincy to another member first.',
      'CAPTAIN_REMOVAL_FORBIDDEN'
    );
  }

  const membership = await prisma.teamMember.findUnique({
    where: {
      teamId_playerId: {
        teamId,
        playerId,
      },
    },
    select: { id: true },
  });

  if (!membership) {
    throw new AppError(404, 'Player is not a member of this team.', 'MEMBER_NOT_FOUND');
  }

  await prisma.teamMember.delete({
    where: { id: membership.id },
  });

  return getTeamById(teamId);
}

export async function transferTeamCaptain(
  teamId: string,
  requesterId: string,
  newCaptainId: string
) {
  return prisma.$transaction(async (tx) => {
    const team = await tx.team.findUnique({
      where: { id: teamId },
      select: { id: true, captainId: true },
    });

    if (!team) {
      throw new AppError(404, 'Team not found.', 'TEAM_NOT_FOUND');
    }

    if (team.captainId !== requesterId) {
      throw new AppError(
        403,
        'Only the current team captain can transfer captaincy.',
        'FORBIDDEN'
      );
    }

    if (newCaptainId === team.captainId) {
      throw new AppError(400, 'Selected player is already the team captain.', 'INVALID_OPERATION');
    }

    const membership = await tx.teamMember.findUnique({
      where: {
        teamId_playerId: {
          teamId,
          playerId: newCaptainId,
        },
      },
      include: {
        player: {
          select: { id: true, role: true },
        },
      },
    });

    if (!membership) {
      throw new AppError(
        404,
        'New captain must be an existing member of the team.',
        'MEMBER_NOT_FOUND'
      );
    }

    if (membership.player.role !== Role.PLAYER) {
      throw new AppError(400, 'Team captain must have the PLAYER role.', 'INVALID_MEMBER_ROLE');
    }

    return tx.team.update({
      where: { id: teamId },
      data: { captainId: newCaptainId },
      include: teamDetailsInclude,
    });
  });
}

