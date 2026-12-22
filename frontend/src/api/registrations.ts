import { apiRequest } from './client';
import {
  Pagination,
  Registration,
  RegistrationStatus,
  RegistrationType,
} from '../types/models';

export async function registerForTournamentApi(
  tournamentId: string,
  payload: { teamId?: string; registrationType?: RegistrationType } = {}
) {
  const res = await apiRequest<{ registration: Registration }>(
    `/tournaments/${tournamentId}/register`,
    {
      method: 'POST',
      body: payload,
    }
  );
  return res;
}

export async function listTournamentRegistrationsApi(
  tournamentId: string,
  params: { page?: number; limit?: number; status?: RegistrationStatus | '' } = {}
) {
  const res = await apiRequest<{ registrations: Registration[]; pagination: Pagination }>(
    `/tournaments/${tournamentId}/registrations`,
    {
      query: { ...params },
    }
  );
  return res.data;
}

export async function listMyRegistrationsApi(
  params: { page?: number; limit?: number; status?: RegistrationStatus | '' } = {}
) {
  const res = await apiRequest<{ registrations: Registration[]; pagination: Pagination }>(
    '/registrations/my',
    {
      query: { ...params },
    }
  );
  return res.data;
}

export async function getRegistrationApi(registrationId: string) {
  const res = await apiRequest<{ registration: Registration }>(
    `/registrations/${registrationId}`
  );
  return res.data.registration;
}

export async function cancelRegistrationApi(registrationId: string) {
  const res = await apiRequest<{ registration: Registration }>(
    `/registrations/${registrationId}/cancel`,
    {
      method: 'PATCH',
    }
  );
  return res;
}

