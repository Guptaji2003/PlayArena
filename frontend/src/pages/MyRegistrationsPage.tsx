import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, XCircle } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { cancelRegistrationApi, listMyRegistrationsApi } from '../api/registrations';
import { Alert } from '../components/ui/Alert';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { EmptyState, LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Pagination } from '../components/ui/Pagination';
import {
  RegistrationStatusBadge,
  RegistrationTypeBadge,
  TournamentStatusBadge,
} from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import {
  Pagination as PaginationMeta,
  Registration,
  RegistrationStatus,
} from '../types/models';
import { formatDateTime } from '../utils/format';

export function MyRegistrationsPage() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<RegistrationStatus | ''>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const [cancelTarget, setCancelTarget] = useState<Registration | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadRegistrations = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listMyRegistrationsApi({
        page,
        limit: 10,
        status: statusFilter || undefined,
      });
      setRegistrations(data.registrations);
      setPagination(data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    void loadRegistrations();
  }, [loadRegistrations]);

  const canCancel = (reg: Registration): boolean => {
    if (reg.status === 'CANCELLED' || reg.status === 'REJECTED') return false;
    if (reg.tournament.status === 'CANCELLED' || reg.tournament.status === 'COMPLETED') {
      return false;
    }
    if (reg.registrationType === 'INDIVIDUAL') {
      return reg.playerId === user?.id;
    }
    return reg.team?.captainId === user?.id;
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setFeedback(null);
    setCancelling(true);
    try {
      const res = await cancelRegistrationApi(cancelTarget.id);
      setCancelTarget(null);
      setFeedback({
        type: 'success',
        message: res.message || 'Registration cancelled.',
      });
      await loadRegistrations();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Registrations</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your individual and team entries across PlayArena tournaments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="reg-status-filter" className="text-sm font-medium text-slate-700">
            Status:
          </label>
          <select
            id="reg-status-filter"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value as RegistrationStatus | '');
            }}
            className="input-field w-44"
          >
            <option value="">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING">Pending</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REJECTED">Rejected</option>
          </select>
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

      {isLoading ? (
        <LoadingSpinner label="Loading your registrations..." />
      ) : registrations.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No registrations found"
          description="You have no tournament registrations matching the selected filter."
          action={
            <Link to="/tournaments" className="btn-primary">
              Browse Tournaments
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
                    <th className="px-5 py-3">Entry Type</th>
                    <th className="px-5 py-3">Registration Status</th>
                    <th className="px-5 py-3">Tournament Status</th>
                    <th className="px-5 py-3">Registered On</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {registrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <Link
                          to={`/tournaments/${reg.tournament.id}`}
                          className="font-semibold text-slate-900 hover:text-emerald-700"
                        >
                          {reg.tournament.name}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {reg.tournament.sport} · {reg.tournament.venue}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <div className="space-y-1">
                          <RegistrationTypeBadge type={reg.registrationType} />
                          {reg.team && (
                            <p className="text-xs text-slate-600">{reg.team.name}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <RegistrationStatusBadge status={reg.status} />
                      </td>
                      <td className="px-5 py-3">
                        <TournamentStatusBadge status={reg.tournament.status} />
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {formatDateTime(reg.createdAt)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/registrations/${reg.id}`}
                            className="btn-secondary px-2.5 py-1 text-xs"
                          >
                            Details
                          </Link>
                          {canCancel(reg) && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(reg)}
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
        title="Cancel Registration"
        description={`Cancel registration for "${cancelTarget?.tournament.name}"? This frees your spot and cannot be undone (you would need to register again while capacity and window permit).`}
        confirmLabel="Yes, Cancel Registration"
        isSubmitting={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}

