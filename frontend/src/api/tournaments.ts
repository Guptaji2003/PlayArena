import { apiRequest } from './client';
import {
  Pagination,
  RegistrationType,
  Tournament,
  TournamentStatus,
} from '../types/models';

export interface ListTournamentsParams {
  page?: number;
  limit?: number;
  search?: string;
  sport?: string;
  status?: TournamentStatus | '';
  registrationType?: RegistrationType | '';
  location?: string;
  date?: string;
}

export interface TournamentPayload {
  name: string;
  description: string;
  sport: string;
  format: string;
  registrationType: RegistrationType;
  maxParticipants: number;
  registrationStartDate: string;
  registrationEndDate: string;
  startDate: string;
  endDate: string;
  venue: string;
}

export async function listTournamentsApi(params: ListTournamentsParams = {}) {
  const res = await apiRequest<{ tournaments: Tournament[]; pagination: Pagination }>(
    '/tournaments',
    {
      query: { ...params },
    }
  );
  return res.data;
}

export async function listOrganizerTournamentsApi(params: ListTournamentsParams = {}) {
  const res = await apiRequest<{ tournaments: Tournament[]; pagination: Pagination }>(
    '/organizer/tournaments',
    {
      query: { ...params },
    }
  );
  return res.data;
}

export async function getTournamentApi(tournamentId: string) {
  const res = await apiRequest<{ tournament: Tournament }>(`/tournaments/${tournamentId}`);
  return res.data.tournament;
}

export async function createTournamentApi(payload: TournamentPayload) {
  const res = await apiRequest<{ tournament: Tournament }>('/tournaments', {
    method: 'POST',
    body: payload,
  });
  return res;
}

export async function updateTournamentApi(
  tournamentId: string,
  payload: Partial<TournamentPayload>
) {
  const res = await apiRequest<{ tournament: Tournament }>(`/tournaments/${tournamentId}`, {
    method: 'PATCH',
    body: payload,
  });
  return res;
}

export async function publishTournamentApi(tournamentId: string) {
  const res = await apiRequest<{ tournament: Tournament }>(
    `/tournaments/${tournamentId}/publish`,
    { method: 'PATCH' }
  );
  return res;
}

export async function unpublishTournamentApi(tournamentId: string) {
  const res = await apiRequest<{ tournament: Tournament }>(
    `/tournaments/${tournamentId}/unpublish`,
    { method: 'PATCH' }
  );
  return res;
}

export async function cancelTournamentApi(tournamentId: string) {
  const res = await apiRequest<{ tournament: Tournament }>(
    `/tournaments/${tournamentId}/cancel`,
    { method: 'PATCH' }
  );
  return res;
}

