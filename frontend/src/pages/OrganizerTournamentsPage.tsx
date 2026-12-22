import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Edit, Eye, Filter, Globe, Lock, PlusCircle, Search, X, XCircle } from 'lucide-react';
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
import { Pagination } from '../components/ui/Pagination';
import {
  RegistrationTypeBadge,
  TournamentStatusBadge,
} from '../components/ui/StatusBadge';
import {
  Pagination as PaginationMeta,
  Tournament,
  TournamentStatus,
} from '../types/models';
import { formatDate } from '../utils/format';

export function OrganizerTournamentsPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);

  const [search, setSearch] = useState('');
  const [sport, setSport] = useState('');
  const [status, setStatus] = useState<TournamentStatus | ''>('');
  const [applied, setApplied] = useState({
    search: '',
    sport: '',
    status: '' as TournamentStatus | '',
  });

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
      const data = await listOrganizerTournamentsApi({
        page,
        limit: 10,
        search: applied.search || undefined,
        sport: applied.sport || undefined,
        status: applied.status || undefined,
      });
      setTournaments(data.tournaments);
      setPagination(data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, applied]);

  useEffect(() => {
    void loadTournaments();
  }, [loadTournaments]);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setApplied({ search, sport, status });
  };

  const handleReset = () => {
    setSearch('');
    setSport('');
    setStatus('');
    setPage(1);
    setApplied({ search: '', sport: '', status: '' });
  };

  const handlePublishToggle = async (tournament: Tournament) => {
    setFeedback(null);
    setBusyId(tournament.id);
    try {
      const res =
        tournament.status === 'DRAFT'
          ? await publishTournamentApi(tournament.id)
          : await unpublishTournamentApi(tournament.id);
      setFeedback({ type: 'success', message: res.message || 'Status updated.' });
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
      setFeedback({ type: 'success', message: res.message || 'Tournament cancelled.' });
      await loadTournaments();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
      setCancelTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Tournaments</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage drafts, published competitions, and registrations.
          </p>
        </div>

        <Link to="/organizer/tournaments/new" className="btn-primary">
          <PlusCircle className="h-4 w-4" />
          Create Tournament
        </Link>
      </div>

      <form onSubmit={handleApply} className="card grid gap-3 p-4 sm:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or venue..."
            className="input-field pl-9"
          />
        </div>
        <input
          type="text"
          value={sport}
          onChange={(e) => setSport(e.target.value)}
          placeholder="Filter by sport..."
          className="input-field"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as TournamentStatus | '')}
          className="input-field"
        >
          <option value="">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
          <option value="REGISTRATION_CLOSED">Registration Closed</option>
          <option value="ONGOING">Ongoing</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1">
            <Filter className="h-4 w-4" />
            Filter
          </button>
          {(applied.search || applied.sport || applied.status) && (
            <button type="button" onClick={handleReset} className="btn-secondary px-3">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </form>

      {feedback && (
        <Alert
          variant={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}

      {isLoading ? (
        <LoadingSpinner label="Loading your tournaments..." />
      ) : tournaments.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No tournaments found"
          description="Create a new tournament or adjust your active filters."
          action={
            <Link to="/organizer/tournaments/new" className="btn-primary">
              <PlusCircle className="h-4 w-4" />
              Create Tournament
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Tournament</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Capacity</th>
                    <th className="px-5 py-3">Event Dates</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {tournaments.map((tournament) => (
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
                      <td className="px-5 py-3 text-slate-700">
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

          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Tournament"
        description={`Are you sure you want to cancel "${cancelTarget?.name}"? Cancelled tournaments cannot be published again.`}
        confirmLabel="Yes, Cancel Tournament"
        isSubmitting={Boolean(busyId)}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}

