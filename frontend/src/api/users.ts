import { apiRequest } from './client';
import { User } from '../types/models';

export async function getMyProfileApi() {
  const res = await apiRequest<{ user: User }>('/users/me');
  return res.data.user;
}

export async function updateMyProfileApi(payload: {
  name?: string;
  email?: string;
  currentPassword?: string;
  newPassword?: string;
}) {
  const res = await apiRequest<{ user: User }>('/users/me', {
    method: 'PATCH',
    body: payload,
  });
  return res;
}

