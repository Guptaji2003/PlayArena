import { Link } from 'react-router-dom';
import { Calendar, MapPin, Trophy, Users } from 'lucide-react';
import { Tournament } from '../types/models';
import { formatDate, isRegistrationWindowOpen } from '../utils/format';
import { RegistrationTypeBadge, TournamentStatusBadge } from './ui/StatusBadge';

export function TournamentCard({ tournament }: { tournament: Tournament }) {
  const spotsLeft = Math.max(0, tournament.maxParticipants - tournament.activeRegistrationsCount);
  const windowOpen = isRegistrationWindowOpen(
    tournament.registrationStartDate,
    tournament.registrationEndDate
  );

  return (
    <div className="card flex flex-col justify-between p-5 transition-shadow hover:shadow-md">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
              <Trophy className="h-3.5 w-3.5" />
              {tournament.sport}
            </span>
            <RegistrationTypeBadge type={tournament.registrationType} />
          </div>
          <TournamentStatusBadge status={tournament.status} />
        </div>

        <h3 className="mt-3 line-clamp-1 text-lg font-bold text-slate-900">
          {tournament.name}
        </h3>
        <p className="mt-1 text-xs font-medium text-slate-500">
          Format: {tournament.format}
        </p>
        <p className="mt-2 line-clamp-2 text-sm text-slate-600">
          {tournament.description}
        </p>

        <dl className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{tournament.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {formatDate(tournament.startDate)} – {formatDate(tournament.endDate)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {tournament.activeRegistrationsCount} / {tournament.maxParticipants}{' '}
              {tournament.registrationType === 'TEAM' ? 'teams' : 'players'} registered
              {tournament.status === 'PUBLISHED' && (
                <span className="ml-1 font-semibold text-emerald-700">
                  ({spotsLeft} spots left)
                </span>
              )}
            </span>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">
          {tournament.status === 'PUBLISHED'
            ? windowOpen
              ? `Reg. closes ${formatDate(tournament.registrationEndDate)}`
              : `Reg. window: ${formatDate(tournament.registrationStartDate)} – ${formatDate(tournament.registrationEndDate)}`
            : `Organizer: ${tournament.organizer.name}`}
        </span>
        <Link
          to={`/tournaments/${tournament.id}`}
          className="btn-primary px-3 py-1.5 text-xs"
        >
          View Details
        </Link>
      </div>
    </div>
  );
}

