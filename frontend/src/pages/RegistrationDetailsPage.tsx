import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, Trophy, XCircle } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { cancelRegistrationApi, getRegistrationApi } from '../api/registrations';
import { Alert } from '../components/ui/Alert';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import {
  RegistrationStatusBadge,
  RegistrationTypeBadge,
  TournamentStatusBadge,
} from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { Registration } from '../types/models';
import { formatDateTime } from '../utils/format';

export function RegistrationDetailsPage() {
  const { registrationId } = useParams<{ registrationId: string }>();
  const { user } = useAuth();

  const [registration, setRegistration] = useState<Registration | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadRegistration = useCallback(async () => {
    if (!registrationId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getRegistrationApi(registrationId);
      setRegistration(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [registrationId]);

  useEffect(() => {
    void loadRegistration();
  }, [loadRegistration]);

  const canCancel = Boolean(
    registration &&
      registration.status !== 'CANCELLED' &&
      registration.status !== 'REJECTED' &&
      registration.tournament.status !== 'CANCELLED' &&
      registration.tournament.status !== 'COMPLETED' &&
      (user?.role === 'ADMIN' ||
        (registration.registrationType === 'INDIVIDUAL' &&
          registration.playerId === user?.id) ||
        (registration.registrationType === 'TEAM' &&
          registration.team?.captainId === user?.id))
  );

  const handleCancel = async () => {
    if (!registration) return;
    setFeedback(null);
    setCancelling(true);
    try {
      const res = await cancelRegistrationApi(registration.id);
      setRegistration(res.data.registration);
      setConfirmCancelOpen(false);
      setFeedback({
        type: 'success',
        message: res.message || 'Registration cancelled.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
      setConfirmCancelOpen(false);
    } finally {
      setCancelling(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner label="Loading registration details..." />;
  }

  if (error || !registration) {
    return (
      <div className="space-y-4">
        <Link to="/registrations/my" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <Alert variant="error" message={error || 'Registration not found.'} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={
            user?.role === 'PLAYER'
              ? '/registrations/my'
              : `/tournaments/${registration.tournament.id}`
          }
          className="btn-secondary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        {canCancel && (
          <button
            type="button"
            onClick={() => setConfirmCancelOpen(true)}
            className="btn-danger"
          >
            <XCircle className="h-4 w-4" />
            Cancel Registration
          </button>
        )}
      </div>

      {feedback && (
        <Alert
          variant={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="card p-6">
        <div className="flex flex-wrap items-center gap-2">
          <RegistrationStatusBadge status={registration.status} />
          <RegistrationTypeBadge type={registration.registrationType} />
          <TournamentStatusBadge status={registration.tournament.status} />
        </div>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          {registration.tournament.name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Registration ID: <span className="font-mono text-xs">{registration.id}</span>
        </p>

        <div className="mt-6 grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2">
          <div className="space-y-2 text-sm">
            <h2 className="font-semibold text-slate-900">Tournament Information</h2>
            <p className="flex items-center gap-2 text-slate-600">
              <Trophy className="h-4 w-4 text-emerald-600" />
              {registration.tournament.sport} · {registration.tournament.format}
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <MapPin className="h-4 w-4 text-emerald-600" />
              {registration.tournament.venue}
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <Calendar className="h-4 w-4 text-emerald-600" />
              {formatDateTime(registration.tournament.startDate)} –{' '}
              {formatDateTime(registration.tournament.endDate)}
            </p>
            <Link
              to={`/tournaments/${registration.tournament.id}`}
              className="inline-block pt-1 font-semibold text-emerald-700 hover:underline"
            >
              Open Tournament Page
            </Link>
          </div>

          <div className="space-y-2 text-sm">
            <h2 className="font-semibold text-slate-900">Participant Details</h2>
            <p className="text-slate-600">
              Registered At: <strong>{formatDateTime(registration.createdAt)}</strong>
            </p>
            {registration.registrationType === 'INDIVIDUAL' && registration.player ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="font-semibold text-slate-900">{registration.player.name}</p>
                <p className="text-xs text-slate-600">{registration.player.email}</p>
              </div>
            ) : registration.team ? (
              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="font-semibold text-slate-900">
                  Team: {registration.team.name}
                </p>
                <p className="text-xs text-slate-600">
                  Captain: {registration.team.captain.name} ({registration.team.captain.email})
                </p>
                <div className="pt-1">
                  <p className="text-xs font-semibold text-slate-700">Roster:</p>
                  <ul className="mt-1 space-y-0.5 text-xs text-slate-600">
                    {registration.team.members.map((m) => (
                      <li key={m.id}>
                        {m.player.name} ({m.player.email})
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmCancelOpen}
        title="Cancel Registration"
        description={`Are you sure you want to cancel your registration for "${registration.tournament.name}"?`}
        confirmLabel="Yes, Cancel Registration"
        isSubmitting={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </div>
  );
}

