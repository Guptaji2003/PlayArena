import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, PlusCircle, Trophy, Users } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { listMyRegistrationsApi } from '../api/registrations';
import { listMyTeamsApi } from '../api/teams';
import { listTournamentsApi } from '../api/tournaments';
import { TournamentCard } from '../components/TournamentCard';
import { Alert } from '../components/ui/Alert';
import { EmptyState, LoadingSpinner } from '../components/ui/LoadingSpinner';
import { RegistrationStatusBadge, RoleBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { Registration, Team, Tournament } from '../types/models';
import { formatDateTime } from '../utils/format';

export function PlayerDashboardPage() {
  const { user } = useAuth();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [totalTournaments, setTotalTournaments] = useState(0);
  const [totalRegistrations, setTotalRegistrations] = useState(0);
  const [totalTeams, setTotalTeams] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const [tourRes, regRes, teamRes] = await Promise.all([
          listTournamentsApi({ page: 1, limit: 3, status: 'PUBLISHED' }),
          listMyRegistrationsApi({ page: 1, limit: 5 }),
          listMyTeamsApi({ page: 1, limit: 5 }),
        ]);
        if (!active) return;
        setTournaments(tourRes.tournaments);
        setTotalTournaments(tourRes.pagination.total);
        setRegistrations(regRes.registrations);
        setTotalRegistrations(regRes.pagination.total);
        setTeams(teamRes.teams);
        setTotalTeams(teamRes.pagination.total);
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) {
    return <LoadingSpinner label="Loading your player dashboard..." />;
  }

  return (
    <div className="space-y-8">
      <div className="card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome back, {user?.name}
            </h1>
            {user && <RoleBadge role={user.role} />}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as {user?.email}. Discover tournaments, manage your squads, and track entries.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/tournaments" className="btn-primary">
            <Trophy className="h-4 w-4" />
            Browse Tournaments
          </Link>
          <Link to="/teams/my" className="btn-secondary">
            <PlusCircle className="h-4 w-4" />
            Create Team
          </Link>
          <Link to="/registrations/my" className="btn-secondary">
            <ClipboardList className="h-4 w-4" />
            My Registrations
          </Link>
        </div>
      </div>

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Published Tournaments
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{totalTournaments}</p>
          <Link
            to="/tournaments"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
          >
            Browse all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            My Registrations
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{totalRegistrations}</p>
          <Link
            to="/registrations/my"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
          >
            View registrations <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            My Teams
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{totalTeams}</p>
          <Link
            to="/teams/my"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
          >
            Manage teams <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Published Tournaments</h2>
          <Link
            to="/tournaments"
            className="text-sm font-semibold text-emerald-700 hover:underline"
          >
            See all
          </Link>
        </div>

        {tournaments.length === 0 ? (
          <EmptyState
            icon={<Trophy className="h-6 w-6" />}
            title="No published tournaments"
            description="Check back soon for upcoming competitions."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {tournaments.map((tournament) => (
              <TournamentCard key={tournament.id} tournament={tournament} />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">My Registrations</h2>
            <Link
              to="/registrations/my"
              className="text-sm font-semibold text-emerald-700 hover:underline"
            >
              View all
            </Link>
          </div>

          {registrations.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              You have not registered for any tournaments yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {registrations.map((reg) => (
                <li key={reg.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link
                      to={`/registrations/${reg.id}`}
                      className="block truncate font-semibold text-slate-900 hover:text-emerald-700"
                    >
                      {reg.tournament.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {reg.registrationType === 'TEAM' && reg.team
                        ? `Team: ${reg.team.name}`
                        : 'Individual Entry'}{' '}
                      · {formatDateTime(reg.createdAt)}
                    </p>
                  </div>
                  <RegistrationStatusBadge status={reg.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">My Teams</h2>
            <Link
              to="/teams/my"
              className="text-sm font-semibold text-emerald-700 hover:underline"
            >
              Manage all
            </Link>
          </div>

          {teams.length === 0 ? (
            <div className="mt-4 space-y-3">
              <p className="text-sm text-slate-500">
                You are not part of any team yet. Create one to enter team tournaments.
              </p>
              <Link to="/teams/my" className="btn-secondary">
                <Users className="h-4 w-4" />
                Create a Team
              </Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {teams.map((team) => (
                <li key={team.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link
                      to={`/teams/${team.id}`}
                      className="block truncate font-semibold text-slate-900 hover:text-emerald-700"
                    >
                      {team.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      Captain: {team.captain.name} · {team.members.length} member
                      {team.members.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  {team.captainId === user?.id && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      Captain
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

