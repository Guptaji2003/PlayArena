import { apiRequest } from './client';
import { Role, User } from '../types/models';

export interface AuthResponse {
  user: User;
  token: string;
}

export async function loginApi(payload: { email: string; password: string }) {
  const res = await apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: payload,
    auth: false,
  });
  return res.data;
}

export async function registerApi(payload: {
  name: string;
  email: string;
  password: string;
  role: Extract<Role, 'PLAYER' | 'ORGANIZER'>;
}) {
  const res = await apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: payload,
    auth: false,
  });
  return res.data;
}

export async function fetchMeApi() {
  const res = await apiRequest<{ user: User }>('/auth/me', {
    method: 'GET',
  });
  return res.data.user;
}

