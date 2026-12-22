import { apiRequest } from './client';
import { AdminOverview, Pagination, Role, Tournament, User } from '../types/models';
import { ListTournamentsParams } from './tournaments';

export async function getAdminOverviewApi() {
  const res = await apiRequest<{ overview: AdminOverview }>('/admin/overview');
  return res.data.overview;
}

export async function listAdminUsersApi(
  params: { page?: number; limit?: number; search?: string; role?: Role | '' } = {}
) {
  const res = await apiRequest<{ users: User[]; pagination: Pagination }>('/admin/users', {
    query: { ...params },
  });
  return res.data;
}

export async function listAdminTournamentsApi(params: ListTournamentsParams = {}) {
  const res = await apiRequest<{ tournaments: Tournament[]; pagination: Pagination }>(
    '/admin/tournaments',
    {
      query: { ...params },
    }
  );
  return res.data;
}

