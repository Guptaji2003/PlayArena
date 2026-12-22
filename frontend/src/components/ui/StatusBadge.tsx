import { RegistrationStatus, RegistrationType, Role, TournamentStatus } from '../../types/models';

const tournamentStatusStyles: Record<TournamentStatus, string> = {
  DRAFT: 'bg-slate-100 text-slate-700 ring-slate-300',
  PUBLISHED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  REGISTRATION_CLOSED: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  ONGOING: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  COMPLETED: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  CANCELLED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

const registrationStatusStyles: Record<RegistrationStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  CONFIRMED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  WAITLISTED: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  REJECTED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  CANCELLED: 'bg-slate-100 text-slate-700 ring-slate-300',
};

const roleStyles: Record<Role, string> = {
  PLAYER: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  ORGANIZER: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  ADMIN: 'bg-purple-50 text-purple-700 ring-purple-600/20',
};

export function TournamentStatusBadge({ status }: { status: TournamentStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tournamentStatusStyles[status]}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function RegistrationStatusBadge({ status }: { status: RegistrationStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${registrationStatusStyles[status]}`}
    >
      {status}
    </span>
  );
}

export function RegistrationTypeBadge({ type }: { type: RegistrationType }) {
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-300">
      {type === 'TEAM' ? 'Team' : 'Individual'}
    </span>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${roleStyles[role]}`}
    >
      {role}
    </span>
  );
}

