import { Role } from '../types/models';

export function getDashboardPath(role: Role): string {
  switch (role) {
    case 'PLAYER':
      return '/player/dashboard';
    case 'ORGANIZER':
      return '/organizer/dashboard';
    case 'ADMIN':
      return '/admin/dashboard';
  }
}

export function formatDateTime(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatDate(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
  }).format(date);
}

export function toDateTimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function isRegistrationWindowOpen(
  registrationStartDate: string,
  registrationEndDate: string
): boolean {
  const now = Date.now();
  const start = new Date(registrationStartDate).getTime();
  const end = new Date(registrationEndDate).getTime();
  return now >= start && now <= end;
}

