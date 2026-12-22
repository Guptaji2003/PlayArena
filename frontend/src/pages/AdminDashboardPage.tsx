import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Shield, Trophy, Users } from 'lucide-react';
import {
  getAdminOverviewApi,
  listAdminTournamentsApi,
  listAdminUsersApi,
} from '../api/admin';
import { getErrorMessage } from '../api/client';
import { Alert } from '../components/ui/Alert';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { RoleBadge, TournamentStatusBadge } from '../components/ui/StatusBadge';
import { AdminOverview, Tournament, User } from '../types/models';
import { formatDate } from '../utils/format';

export function AdminDashboardPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [recentTournaments, setRecentTournaments] = useState<Tournament[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const [overviewData, usersData, tournamentsData] = await Promise.all([
          getAdminOverviewApi(),
          listAdminUsersApi({ page: 1, limit: 5 }),
          listAdminTournamentsApi({ page: 1, limit: 5 }),
        ]);
        if (!active) return;
        setOverview(overviewData);
        setRecentUsers(usersData.users);
        setRecentTournaments(tournamentsData.tournaments);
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
    return <LoadingSpinner label="Loading platform overview..." />;
  }

  return (
    <div className="space-y-8">
      <div className="card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-purple-600" />
            <h1 className="text-2xl font-bold text-slate-900">
              Platform Administration
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Monitor users, teams, registrations, and tournaments across PlayArena.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/admin/users" className="btn-secondary">
            <Users className="h-4 w-4" />
            Manage Users
          </Link>
          <Link to="/admin/tournaments" className="btn-primary">
            <Trophy className="h-4 w-4" />
            Manage Tournaments
          </Link>
        </div>
      </div>

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}

      {overview && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Users
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{overview.totalUsers}</p>
            <p className="mt-1 text-xs text-slate-500">
              Players: {overview.usersByRole.PLAYER || 0} · Organizers:{' '}
              {overview.usersByRole.ORGANIZER || 0}
            </p>
          </div>

          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Tournaments
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {overview.totalTournaments}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Published: {overview.tournamentsByStatus.PUBLISHED || 0} · Drafts:{' '}
              {overview.tournamentsByStatus.DRAFT || 0}
            </p>
          </div>

          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Teams
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{overview.totalTeams}</p>
          </div>

          <div className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Active Registrations
            </p>
            <p className="mt-2 text-3xl font-bold text-emerald-700">
              {overview.totalActiveRegistrations}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Users</h2>
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-slate-100">
            {recentUsers.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{u.name}</p>
                  <p className="truncate text-xs text-slate-500">{u.email}</p>
                </div>
                <RoleBadge role={u.role} />
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Tournaments</h2>
            <Link
              to="/admin/tournaments"
              className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline"
            >
              Manage all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-slate-100">
            {recentTournaments.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <Link
                    to={`/tournaments/${t.id}`}
                    className="block truncate font-semibold text-slate-900 hover:text-emerald-700"
                  >
                    {t.name}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {t.sport} · {formatDate(t.startDate)} · {t.activeRegistrationsCount}/
                    {t.maxParticipants}
                  </p>
                </div>
                <TournamentStatusBadge status={t.status} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

