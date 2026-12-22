import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit, Eye, Filter, Globe, Lock, Search, Trophy, XCircle } from 'lucide-react';
import { listAdminTournamentsApi } from '../api/admin';
import { getErrorMessage } from '../api/client';
import {
  cancelTournamentApi,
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

export function AdminTournamentsPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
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
      const data = await listAdminTournamentsApi({
        page,
        limit: 12,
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
    setApplied({ search: search.trim(), sport: sport.trim(), status });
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
      <div>
        <h1 className="text-2xl font-bold text-slate-900">All Platform Tournaments</h1>
        <p className="mt-1 text-sm text-slate-600">
          View and manage tournaments across all organizers and statuses.
        </p>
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
        <button type="submit" className="btn-primary">
          <Filter className="h-4 w-4" />
          Apply Filters
        </button>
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
        <LoadingSpinner label="Loading tournaments..." />
      ) : tournaments.length === 0 ? (
        <EmptyState
          icon={<Trophy className="h-6 w-6" />}
          title="No tournaments found"
          description="No tournaments matched the selected filters."
        />
      ) : (
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Tournament</th>
                    <th className="px-5 py-3">Organizer</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Capacity</th>
                    <th className="px-5 py-3">Start</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {tournaments.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <Link
                          to={`/tournaments/${t.id}`}
                          className="font-semibold text-slate-900 hover:text-emerald-700"
                        >
                          {t.name}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {t.sport} · {t.venue}
                        </p>
                      </td>
                      <td className="px-5 py-3 text-slate-700">{t.organizer.name}</td>
                      <td className="px-5 py-3">
                        <RegistrationTypeBadge type={t.registrationType} />
                      </td>
                      <td className="px-5 py-3">
                        <TournamentStatusBadge status={t.status} />
                      </td>
                      <td className="px-5 py-3 text-slate-700">
                        {t.activeRegistrationsCount} / {t.maxParticipants}
                      </td>
                      <td className="px-5 py-3 text-slate-600">{formatDate(t.startDate)}</td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <Link
                            to={`/tournaments/${t.id}`}
                            className="btn-secondary px-2.5 py-1 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Link>
                          {t.status !== 'CANCELLED' && t.status !== 'COMPLETED' && (
                            <Link
                              to={`/organizer/tournaments/${t.id}/edit`}
                              className="btn-secondary px-2.5 py-1 text-xs"
                            >
                              <Edit className="h-3.5 w-3.5" />
                              Edit
                            </Link>
                          )}
                          {t.status === 'DRAFT' && (
                            <button
                              type="button"
                              disabled={busyId === t.id}
                              onClick={() => handlePublishToggle(t)}
                              className="btn-primary px-2.5 py-1 text-xs"
                            >
                              <Globe className="h-3.5 w-3.5" />
                              Publish
                            </button>
                          )}
                          {t.status === 'PUBLISHED' && (
                            <button
                              type="button"
                              disabled={busyId === t.id}
                              onClick={() => handlePublishToggle(t)}
                              className="btn-secondary px-2.5 py-1 text-xs"
                            >
                              <Lock className="h-3.5 w-3.5" />
                              Unpublish
                            </button>
                          )}
                          {t.status !== 'CANCELLED' && t.status !== 'COMPLETED' && (
                            <button
                              type="button"
                              disabled={busyId === t.id}
                              onClick={() => setCancelTarget(t)}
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
        description={`Cancel "${cancelTarget?.name}"? Cancelled tournaments cannot be published again.`}
        confirmLabel="Yes, Cancel Tournament"
        isSubmitting={Boolean(busyId)}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}

