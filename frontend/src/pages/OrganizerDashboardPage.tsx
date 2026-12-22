import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Edit, Eye, Globe, Lock, PlusCircle, XCircle } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import {
  cancelTournamentApi,
  listOrganizerTournamentsApi,
  publishTournamentApi,
  unpublishTournamentApi,
} from '../api/tournaments';
import { Alert } from '../components/ui/Alert';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { EmptyState, LoadingSpinner } from '../components/ui/LoadingSpinner';
import {
  RegistrationTypeBadge,
  RoleBadge,
  TournamentStatusBadge,
} from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { Tournament } from '../types/models';
import { formatDate } from '../utils/format';

export function OrganizerDashboardPage() {
  const { user } = useAuth();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const [busyId, setBusyId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Tournament | null>(null);

  const loadTournaments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listOrganizerTournamentsApi({ page: 1, limit: 100 });
      setTournaments(data.tournaments);
      setTotalCount(data.pagination.total);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTournaments();
  }, [loadTournaments]);

  const handlePublishToggle = async (tournament: Tournament) => {
    setFeedback(null);
    setBusyId(tournament.id);
    try {
      const res =
        tournament.status === 'DRAFT'
          ? await publishTournamentApi(tournament.id)
          : await unpublishTournamentApi(tournament.id);
      setFeedback({
        type: 'success',
        message: res.message || 'Tournament status updated.',
      });
      await loadTournaments();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setFeedback(null);
    setBusyId(cancelTarget.id);
    try {
      const res = await cancelTournamentApi(cancelTarget.id);
      setCancelTarget(null);
      setFeedback({
        type: 'success',
        message: res.message || 'Tournament cancelled.',
      });
      await loadTournaments();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
      setCancelTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) {
    return <LoadingSpinner label="Loading organizer dashboard..." />;
  }

  const publishedCount = tournaments.filter((t) => t.status === 'PUBLISHED').length;
  const draftCount = tournaments.filter((t) => t.status === 'DRAFT').length;
  const totalActiveRegs = tournaments.reduce(
    (sum, t) => sum + t.activeRegistrationsCount,
    0
  );

  return (
    <div className="space-y-8">
      <div className="card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome, {user?.name}
            </h1>
            {user && <RoleBadge role={user.role} />}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Create tournaments, control publishing status, and monitor registrations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/organizer/tournaments/new" className="btn-primary">
            <PlusCircle className="h-4 w-4" />
            Create Tournament
          </Link>
          <Link to="/organizer/tournaments" className="btn-secondary">
            <Calendar className="h-4 w-4" />
            Manage All
          </Link>
        </div>
      </div>

      {feedback && (
        <Alert
          variant={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Tournaments
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{totalCount}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Published
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{publishedCount}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Drafts
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-700">{draftCount}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Active Registrations
          </p>
          <p className="mt-2 text-3xl font-bold text-sky-700">{totalActiveRegs}</p>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Your Tournaments</h2>
          <Link
            to="/organizer/tournaments"
            className="text-sm font-semibold text-emerald-700 hover:underline"
          >
            View & Filter All
          </Link>
        </div>

        {tournaments.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-6 w-6" />}
            title="No tournaments created yet"
            description="Create your first tournament as a draft, configure dates and capacity, then publish it for players."
            action={
              <Link to="/organizer/tournaments/new" className="btn-primary">
                <PlusCircle className="h-4 w-4" />
                Create Tournament
              </Link>
            }
          />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Tournament</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Registrations</th>
                    <th className="px-5 py-3">Event Dates</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {tournaments.slice(0, 10).map((tournament) => (
                    <tr key={tournament.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <Link
                          to={`/tournaments/${tournament.id}`}
                          className="font-semibold text-slate-900 hover:text-emerald-700"
                        >
                          {tournament.name}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {tournament.sport} · {tournament.venue}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <RegistrationTypeBadge type={tournament.registrationType} />
                      </td>
                      <td className="px-5 py-3">
                        <TournamentStatusBadge status={tournament.status} />
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-800">
                        {tournament.activeRegistrationsCount} / {tournament.maxParticipants}
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {formatDate(tournament.startDate)} – {formatDate(tournament.endDate)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <Link
                            to={`/tournaments/${tournament.id}`}
                            className="btn-secondary px-2.5 py-1 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Link>
                          {tournament.status !== 'CANCELLED' &&
                            tournament.status !== 'COMPLETED' && (
                              <Link
                                to={`/organizer/tournaments/${tournament.id}/edit`}
                                className="btn-secondary px-2.5 py-1 text-xs"
                              >
                                <Edit className="h-3.5 w-3.5" />
                                Edit
                              </Link>
                            )}
                          {tournament.status === 'DRAFT' && (
                            <button
                              type="button"
                              disabled={busyId === tournament.id}
                              onClick={() => handlePublishToggle(tournament)}
                              className="btn-primary px-2.5 py-1 text-xs"
                            >
                              <Globe className="h-3.5 w-3.5" />
                              Publish
                            </button>
                          )}
                          {tournament.status === 'PUBLISHED' && (
                            <button
                              type="button"
                              disabled={busyId === tournament.id}
                              onClick={() => handlePublishToggle(tournament)}
                              className="btn-secondary px-2.5 py-1 text-xs"
                            >
                              <Lock className="h-3.5 w-3.5" />
                              Unpublish
                            </button>
                          )}
                          {tournament.status !== 'CANCELLED' &&
                            tournament.status !== 'COMPLETED' && (
                              <button
                                type="button"
                                disabled={busyId === tournament.id}
                                onClick={() => setCancelTarget(tournament)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Cancel
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Tournament"
        description={`Cancel "${cancelTarget?.name}"? Cancelled tournaments cannot be published again.`}
        confirmLabel="Yes, Cancel Tournament"
        isSubmitting={Boolean(busyId)}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}

