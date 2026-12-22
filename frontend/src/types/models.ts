export type Role = 'PLAYER' | 'ORGANIZER' | 'ADMIN';

export type TournamentStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'REGISTRATION_CLOSED'
  | 'ONGOING'
  | 'COMPLETED'
  | 'CANCELLED';

export type RegistrationType = 'INDIVIDUAL' | 'TEAM';

export type RegistrationStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'WAITLISTED'
  | 'REJECTED'
  | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Tournament {
  id: string;
  name: string;
  description: string;
  sport: string;
  format: string;
  registrationType: RegistrationType;
  maxParticipants: number;
  activeRegistrationsCount: number;
  registrationStartDate: string;
  registrationEndDate: string;
  startDate: string;
  endDate: string;
  venue: string;
  status: TournamentStatus;
  organizerId: string;
  organizer: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  teamId: string;
  playerId: string;
  createdAt: string;
  player: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
}

export interface Team {
  id: string;
  name: string;
  description: string | null;
  captainId: string;
  captain: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
  members: TeamMember[];
  _count?: {
    members: number;
    registrations: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Registration {
  id: string;
  tournamentId: string;
  playerId: string | null;
  teamId: string | null;
  registrationType: RegistrationType;
  status: RegistrationStatus;
  createdAt: string;
  updatedAt: string;
  tournament: {
    id: string;
    name: string;
    sport: string;
    format: string;
    registrationType: RegistrationType;
    maxParticipants: number;
    registrationStartDate: string;
    registrationEndDate: string;
    startDate: string;
    endDate: string;
    venue: string;
    status: TournamentStatus;
    organizerId: string;
  };
  player: {
    id: string;
    name: string;
    email: string;
    role: Role;
  } | null;
  team: {
    id: string;
    name: string;
    description: string | null;
    captainId: string;
    captain: {
      id: string;
      name: string;
      email: string;
    };
    members: Array<{
      id: string;
      player: {
        id: string;
        name: string;
        email: string;
      };
    }>;
  } | null;
}

export interface AdminOverview {
  totalUsers: number;
  totalTournaments: number;
  totalTeams: number;
  totalActiveRegistrations: number;
  usersByRole: Record<string, number>;
  tournamentsByStatus: Record<string, number>;
}

