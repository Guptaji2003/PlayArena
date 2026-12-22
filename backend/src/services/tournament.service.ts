import { Prisma, RegistrationStatus, RegistrationType, Role, TournamentStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { publicUserSelect } from './auth.service';
import { AppError } from '../utils/appError';

export interface CreateTournamentInput {
  name: string;
  description: string;
  sport: string;
  format: string;
  registrationType: RegistrationType;
  maxParticipants: number;
  registrationStartDate: Date;
  registrationEndDate: Date;
  startDate: Date;
  endDate: Date;
  venue: string;
}

export type UpdateTournamentInput = Partial<CreateTournamentInput>;

export interface ListTournamentsQuery {
  page: number;
  limit: number;
  search?: string;
  sport?: string;
  status?: TournamentStatus;
  registrationType?: RegistrationType;
  location?: string;
  date?: Date;
  startDateFrom?: Date;
  startDateTo?: Date;
}

const activeRegistrationStatuses: RegistrationStatus[] = [
  RegistrationStatus.CONFIRMED,
  RegistrationStatus.PENDING,
];

const tournamentInclude = {
  organizer: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  _count: {
    select: {
      registrations: {
        where: {
          status: {
            in: activeRegistrationStatuses,
          },
        },
      },
    },
  },
} as const;

export function validateTournamentDates(dates: {
  registrationStartDate: Date;
  registrationEndDate: Date;
  startDate: Date;
  endDate: Date;
}): void {
  const { registrationStartDate, registrationEndDate, startDate, endDate } = dates;

  if (registrationStartDate > registrationEndDate) {
    throw new AppError(
      400,
      'Registration start date must not be after registration end date.',
      'INVALID_DATES'
    );
  }

  if (startDate > endDate) {
    throw new AppError(
      400,
      'Tournament start date must not be after tournament end date.',
      'INVALID_DATES'
    );
  }

  if (registrationStartDate > startDate) {
    throw new AppError(
      400,
      'Registration start date must not be after tournament start date.',
      'INVALID_DATES'
    );
  }

  if (registrationEndDate > startDate) {
    throw new AppError(
      400,
      'Registration end date must not be after tournament start date.',
      'INVALID_DATES'
    );
  }
}

function formatTournament<T extends { _count: { registrations: number } }>(tournament: T) {
  const { _count, ...rest } = tournament;
  return {
    ...rest,
    activeRegistrationsCount: _count.registrations,
  };
}

export async function createTournament(organizerId: string, input: CreateTournamentInput) {
  validateTournamentDates({
    registrationStartDate: input.registrationStartDate,
    registrationEndDate: input.registrationEndDate,
    startDate: input.startDate,
    endDate: input.endDate,
  });

  const tournament = await prisma.tournament.create({
    data: {
      name: input.name.trim(),
      description: input.description.trim(),
      sport: input.sport.trim(),
      format: input.format.trim(),
      registrationType: input.registrationType,
      maxParticipants: input.maxParticipants,
      registrationStartDate: input.registrationStartDate,
      registrationEndDate: input.registrationEndDate,
      startDate: input.startDate,
      endDate: input.endDate,
      venue: input.venue.trim(),
      status: TournamentStatus.DRAFT,
      organizerId,
    },
    include: tournamentInclude,
  });

  return formatTournament(tournament);
}

function buildTournamentFilters(query: ListTournamentsQuery): Prisma.TournamentWhereInput {
  const where: Prisma.TournamentWhereInput = {};

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
      { sport: { contains: query.search, mode: 'insensitive' } },
      { venue: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  if (query.sport) {
    where.sport = { contains: query.sport, mode: 'insensitive' };
  }

  if (query.registrationType) {
    where.registrationType = query.registrationType;
  }

  if (query.location) {
    where.venue = { contains: query.location, mode: 'insensitive' };
  }

  if (query.date) {
    const startOfDay = new Date(query.date);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(query.date);
    endOfDay.setUTCHours(23, 59, 59, 999);

    where.AND = [
      ...(Array.isArray(where.AND) ? where.AND : []),
      { startDate: { lte: endOfDay } },
      { endDate: { gte: startOfDay } },
    ];
  }

  if (query.startDateFrom || query.startDateTo) {
    where.startDate = {
      ...(query.startDateFrom ? { gte: query.startDateFrom } : {}),
      ...(query.startDateTo ? { lte: query.startDateTo } : {}),
    };
  }

  return where;
}

export async function listTournaments(
  query: ListTournamentsQuery,
  requester?: { id: string; role: Role }
) {
  const where = buildTournamentFilters(query);

  if (requester?.role === Role.ADMIN) {
    if (query.status) {
      where.status = query.status;
    }
  } else if (requester?.role === Role.ORGANIZER) {
    if (query.status && query.status !== TournamentStatus.PUBLISHED) {
      where.status = query.status;
      where.organizerId = requester.id;
    } else {
      where.status = TournamentStatus.PUBLISHED;
    }
  } else {
    if (query.status && query.status !== TournamentStatus.PUBLISHED) {
      throw new AppError(
        403,
        'Only published tournaments are visible to players and public users.',
        'FORBIDDEN'
      );
    }
    where.status = TournamentStatus.PUBLISHED;
  }

  const skip = (query.page - 1) * query.limit;

  const [rows, total] = await Promise.all([
    prisma.tournament.findMany({
      where,
      include: tournamentInclude,
      orderBy: { startDate: 'asc' },
      skip,
      take: query.limit,
    }),
    prisma.tournament.count({ where }),
  ]);

  return {
    tournaments: rows.map(formatTournament),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function listOrganizerTournaments(
  organizerId: string,
  query: ListTournamentsQuery
) {
  const where = buildTournamentFilters(query);
  where.organizerId = organizerId;
  if (query.status) {
    where.status = query.status;
  }

  const skip = (query.page - 1) * query.limit;

  const [rows, total] = await Promise.all([
    prisma.tournament.findMany({
      where,
      include: tournamentInclude,
      orderBy: { createdAt: 'desc' },
      skip,
      take: query.limit,
    }),
    prisma.tournament.count({ where }),
  ]);

  return {
    tournaments: rows.map(formatTournament),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit) || 1,
    },
  };
}

export async function getTournamentById(
  tournamentId: string,
  requester?: { id: string; role: Role }
) {
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: tournamentInclude,
  });

  if (!tournament) {
    throw new AppError(404, 'Tournament not found.', 'TOURNAMENT_NOT_FOUND');
  }

  const isOwnerOrAdmin =
    requester?.role === Role.ADMIN || requester?.id === tournament.organizerId;

  if (tournament.status === TournamentStatus.DRAFT && !isOwnerOrAdmin) {
    throw new AppError(
      403,
      'You do not have permission to view this draft tournament.',
      'FORBIDDEN'
    );
  }

  return formatTournament(tournament);
}

function assertTournamentOwnerOrAdmin(
  organizerId: string,
  requester: { id: string; role: Role }
): void {
  if (requester.role !== Role.ADMIN && organizerId !== requester.id) {
    throw new AppError(
      403,
      'You do not have permission to modify this tournament.',
      'FORBIDDEN'
    );
  }
}

export async function updateTournament(
  tournamentId: string,
  requester: { id: string; role: Role },
  input: UpdateTournamentInput
) {
  const existing = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: {
      _count: {
        select: {
          registrations: {
            where: { status: { in: activeRegistrationStatuses } },
          },
        },
      },
    },
  });

  if (!existing) {
    throw new AppError(404, 'Tournament not found.', 'TOURNAMENT_NOT_FOUND');
  }

  assertTournamentOwnerOrAdmin(existing.organizerId, requester);

  if (
    existing.status === TournamentStatus.CANCELLED ||
    existing.status === TournamentStatus.COMPLETED
  ) {
    throw new AppError(
      409,
      `Cannot edit a tournament with status ${existing.status}.`,
      'INVALID_TOURNAMENT_STATE'
    );
  }

  const activeRegistrations = existing._count.registrations;

  if (
    input.registrationType !== undefined &&
    input.registrationType !== existing.registrationType &&
    activeRegistrations > 0
  ) {
    throw new AppError(
      409,
      'Cannot change registration type when active registrations exist.',
      'ACTIVE_REGISTRATIONS_EXIST'
    );
  }

  if (
    input.maxParticipants !== undefined &&
    input.maxParticipants < activeRegistrations
  ) {
    throw new AppError(
      409,
      `Cannot reduce maxParticipants below current active registrations (${activeRegistrations}).`,
      'CAPACITY_BELOW_REGISTERED'
    );
  }

  validateTournamentDates({
    registrationStartDate: input.registrationStartDate ?? existing.registrationStartDate,
    registrationEndDate: input.registrationEndDate ?? existing.registrationEndDate,
    startDate: input.startDate ?? existing.startDate,
    endDate: input.endDate ?? existing.endDate,
  });

  const updated = await prisma.tournament.update({
    where: { id: tournamentId },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.sport !== undefined ? { sport: input.sport.trim() } : {}),
      ...(input.format !== undefined ? { format: input.format.trim() } : {}),
      ...(input.registrationType !== undefined
        ? { registrationType: input.registrationType }
        : {}),
      ...(input.maxParticipants !== undefined
        ? { maxParticipants: input.maxParticipants }
        : {}),
      ...(input.registrationStartDate !== undefined
        ? { registrationStartDate: input.registrationStartDate }
        : {}),
      ...(input.registrationEndDate !== undefined
        ? { registrationEndDate: input.registrationEndDate }
        : {}),
      ...(input.startDate !== undefined ? { startDate: input.startDate } : {}),
      ...(input.endDate !== undefined ? { endDate: input.endDate } : {}),
      ...(input.venue !== undefined ? { venue: input.venue.trim() } : {}),
    },
    include: tournamentInclude,
  });

  return formatTournament(updated);
}

export async function publishTournament(
  tournamentId: string,
  requester: { id: string; role: Role }
) {
  const existing = await prisma.tournament.findUnique({
    where: { id: tournamentId },
  });

  if (!existing) {
    throw new AppError(404, 'Tournament not found.', 'TOURNAMENT_NOT_FOUND');
  }

  assertTournamentOwnerOrAdmin(existing.organizerId, requester);

  if (existing.status !== TournamentStatus.DRAFT) {
    throw new AppError(
      409,
      `Cannot publish tournament from status ${existing.status}. Only DRAFT tournaments can be published.`,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const updated = await prisma.tournament.update({
    where: { id: tournamentId },
    data: { status: TournamentStatus.PUBLISHED },
    include: tournamentInclude,
  });

  return formatTournament(updated);
}

export async function unpublishTournament(
  tournamentId: string,
  requester: { id: string; role: Role }
) {
  const existing = await prisma.tournament.findUnique({
    where: { id: tournamentId },
  });

  if (!existing) {
    throw new AppError(404, 'Tournament not found.', 'TOURNAMENT_NOT_FOUND');
  }

  assertTournamentOwnerOrAdmin(existing.organizerId, requester);

  if (existing.status !== TournamentStatus.PUBLISHED) {
    throw new AppError(
      409,
      `Cannot unpublish tournament from status ${existing.status}. Only PUBLISHED tournaments can be unpublished.`,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const updated = await prisma.tournament.update({
    where: { id: tournamentId },
    data: { status: TournamentStatus.DRAFT },
    include: tournamentInclude,
  });

  return formatTournament(updated);
}

export async function cancelTournament(
  tournamentId: string,
  requester: { id: string; role: Role }
) {
  const existing = await prisma.tournament.findUnique({
    where: { id: tournamentId },
  });

  if (!existing) {
    throw new AppError(404, 'Tournament not found.', 'TOURNAMENT_NOT_FOUND');
  }

  assertTournamentOwnerOrAdmin(existing.organizerId, requester);

  if (
    existing.status === TournamentStatus.CANCELLED ||
    existing.status === TournamentStatus.COMPLETED
  ) {
    throw new AppError(
      409,
      `Cannot cancel tournament with status ${existing.status}.`,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const updated = await prisma.tournament.update({
    where: { id: tournamentId },
    data: { status: TournamentStatus.CANCELLED },
    include: tournamentInclude,
  });

  return formatTournament(updated);
}

export { publicUserSelect };

