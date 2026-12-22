import { apiRequest } from './client';
import { Pagination, Team } from '../types/models';

export async function listMyTeamsApi(params: { page?: number; limit?: number; search?: string } = {}) {
  const res = await apiRequest<{ teams: Team[]; pagination: Pagination }>('/teams/my-teams', {
    query: { ...params },
  });
  return res.data;
}

export async function listAllTeamsApi(params: { page?: number; limit?: number; search?: string } = {}) {
  const res = await apiRequest<{ teams: Team[]; pagination: Pagination }>('/teams', {
    query: { ...params },
  });
  return res.data;
}

export async function getTeamApi(teamId: string) {
  const res = await apiRequest<{ team: Team }>(`/teams/${teamId}`);
  return res.data.team;
}

export async function createTeamApi(payload: { name: string; description?: string }) {
  const res = await apiRequest<{ team: Team }>('/teams', {
    method: 'POST',
    body: payload,
  });
  return res;
}

export async function updateTeamApi(
  teamId: string,
  payload: { name?: string; description?: string | null }
) {
  const res = await apiRequest<{ team: Team }>(`/teams/${teamId}`, {
    method: 'PATCH',
    body: payload,
  });
  return res;
}

export async function deleteTeamApi(teamId: string) {
  const res = await apiRequest<void>(`/teams/${teamId}`, {
    method: 'DELETE',
  });
  return res;
}

export async function addTeamMemberApi(
  teamId: string,
  payload: { playerId?: string; email?: string }
) {
  const res = await apiRequest<{ team: Team }>(`/teams/${teamId}/members`, {
    method: 'POST',
    body: payload,
  });
  return res;
}

export async function removeTeamMemberApi(teamId: string, playerId: string) {
  const res = await apiRequest<{ team: Team }>(`/teams/${teamId}/members/${playerId}`, {
    method: 'DELETE',
  });
  return res;
}

export async function transferTeamCaptainApi(teamId: string, newCaptainId: string) {
  const res = await apiRequest<{ team: Team }>(`/teams/${teamId}/transfer-captain`, {
    method: 'PATCH',
    body: { newCaptainId },
  });
  return res;
}

