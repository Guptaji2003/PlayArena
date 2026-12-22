import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Edit,
  Globe,
  Lock,
  MapPin,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { getErrorMessage } from '../api/client';
import {
  listMyRegistrationsApi,
  listTournamentRegistrationsApi,
  registerForTournamentApi,
} from '../api/registrations';
import { listMyTeamsApi } from '../api/teams';
import {
  cancelTournamentApi,
  getTournamentApi,
  publishTournamentApi,
  unpublishTournamentApi,
} from '../api/tournaments';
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
  Team,
  Tournament,
} from '../types/models';
import { formatDateTime, isRegistrationWindowOpen } from '../utils/format';

export function TournamentDetailsPage() {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const { user } = useAuth();

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  // Player registration state
  const [myTeams, setMyTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [existingRegistration, setExistingRegistration] = useState<Registration | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  // Organizer/Admin management & registrations list state
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [regPagination, setRegPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [regPage, setRegPage] = useState(1);
  const [loadingRegs, setLoadingRegs] = useState(false);

  const [actionLoading, setActionLoading] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const canManage = useMemo(() => {
    if (!user || !tournament) return false;
    return user.role === 'ADMIN' || user.id === tournament.organizerId;
  }, [user, tournament]);

  const loadTournament = useCallback(async () => {
    if (!tournamentId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getTournamentApi(tournamentId);
      setTournament(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [tournamentId]);

  const loadPlayerContext = useCallback(async () => {
    if (!user || user.role !== 'PLAYER' || !tournamentId) return;
    try {
      const [teamsRes, regsRes] = await Promise.all([
        listMyTeamsApi({ limit: 100 }),
        listMyRegistrationsApi({ limit: 100 }),
      ]);
      const captained = teamsRes.teams.filter((t) => t.captainId === user.id);
      setMyTeams(captained);
      setSelectedTeamId((prev) => prev || (captained.length > 0 ? captained[0].id : ''));

      const activeInTournament = regsRes.registrations.find(
        (r) =>
          r.tournamentId === tournamentId &&
          r.status !== 'CANCELLED' &&
          r.status !== 'REJECTED'
      );
      setExistingRegistration(activeInTournament || null);
    } catch {
      // Non-fatal background context load; main actions still show exact backend errors
    }
  }, [user, tournamentId]);

  const loadTournamentRegistrations = useCallback(async () => {
    if (!tournamentId || !canManage) return;
    setLoadingRegs(true);
    try {
      const data = await listTournamentRegistrationsApi(tournamentId, {
        page: regPage,
        limit: 10,
      });
      setRegistrations(data.registrations);
      setRegPagination(data.pagination);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setLoadingRegs(false);
    }
  }, [tournamentId, canManage, regPage]);

  useEffect(() => {
    void loadTournament();
  }, [loadTournament]);

  useEffect(() => {
    void loadPlayerContext();
  }, [loadPlayerContext]);

  useEffect(() => {
    void loadTournamentRegistrations();
  }, [loadTournamentRegistrations]);

  const handleRegisterIndividual = async () => {
    if (!tournament) return;
    setFeedback(null);
    setIsRegistering(true);
    try {
      const res = await registerForTournamentApi(tournament.id, {
        registrationType: 'INDIVIDUAL',
      });
      setFeedback({
        type: 'success',
        message: res.message || 'Your individual registration is confirmed!',
      });
      await Promise.all([loadTournament(), loadPlayerContext()]);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setIsRegistering(false);
    }
  };

  const handleRegisterTeam = async () => {
    if (!tournament) return;
    if (!selectedTeamId) {
      setFeedback({ type: 'error', message: 'Please select a team you captain.' });
      return;
    }
    setFeedback(null);
    setIsRegistering(true);
    try {
      const res = await registerForTournamentApi(tournament.id, {
        registrationType: 'TEAM',
        teamId: selectedTeamId,
      });
      setFeedback({
        type: 'success',
        message: res.message || 'Your team registration is confirmed!',
      });
      await Promise.all([loadTournament(), loadPlayerContext()]);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setIsRegistering(false);
    }
  };

  const handlePublishToggle = async () => {
    if (!tournament) return;
    setFeedback(null);
    setActionLoading(true);
    try {
      const res =
        tournament.status === 'DRAFT'
          ? await publishTournamentApi(tournament.id)
          : await unpublishTournamentApi(tournament.id);
      setTournament(res.data.tournament);
      setFeedback({
        type: 'success',
        message: res.message || 'Tournament status updated.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelTournament = async () => {
    if (!tournament) return;
    setFeedback(null);
    setActionLoading(true);
    try {
      const res = await cancelTournamentApi(tournament.id);
      setTournament(res.data.tournament);
      setConfirmCancelOpen(false);
      setFeedback({
        type: 'success',
        message: res.message || 'Tournament has been cancelled.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setActionLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner label="Loading tournament details..." />;
  }

  if (error || !tournament) {
    return (
      <div className="space-y-4">
        <Link to="/tournaments" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to Tournaments
        </Link>
        <Alert
          variant="error"
          title="Unable to load tournament"
          message={error || 'Tournament not found.'}
        />
      </div>
    );
  }

  const windowOpen = isRegistrationWindowOpen(
    tournament.registrationStartDate,
    tournament.registrationEndDate
  );
  const isFull = tournament.activeRegistrationsCount >= tournament.maxParticipants;
  const canAcceptRegistrations =
    tournament.status === 'PUBLISHED' && windowOpen && !isFull;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={
            user?.role === 'ORGANIZER'
              ? '/organizer/tournaments'
              : user?.role === 'ADMIN'
                ? '/admin/tournaments'
                : '/tournaments'
          }
          className="btn-secondary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            {tournament.status !== 'CANCELLED' && tournament.status !== 'COMPLETED' && (
              <Link
                to={`/organizer/tournaments/${tournament.id}/edit`}
                className="btn-secondary"
              >
                <Edit className="h-4 w-4" />
                Edit Tournament
              </Link>
            )}

            {tournament.status === 'DRAFT' && (
              <button
                type="button"
                onClick={handlePublishToggle}
                disabled={actionLoading}
                className="btn-primary"
              >
                <Globe className="h-4 w-4" />
                {actionLoading ? 'Publishing...' : 'Publish'}
              </button>
            )}

            {tournament.status === 'PUBLISHED' && (
              <button
                type="button"
                onClick={handlePublishToggle}
                disabled={actionLoading}
                className="btn-secondary"
              >
                <Lock className="h-4 w-4" />
                {actionLoading ? 'Updating...' : 'Unpublish'}
              </button>
            )}

            {tournament.status !== 'CANCELLED' && tournament.status !== 'COMPLETED' && (
              <button
                type="button"
                onClick={() => setConfirmCancelOpen(true)}
                disabled={actionLoading}
                className="btn-danger"
              >
                <XCircle className="h-4 w-4" />
                Cancel Tournament
              </button>
            )}
          </div>
        )}
      </div>

      {feedback && (
        <Alert
          variant={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <Trophy className="h-3.5 w-3.5" />
              {tournament.sport}
            </span>
            <RegistrationTypeBadge type={tournament.registrationType} />
            <TournamentStatusBadge status={tournament.status} />
          </div>

          <h1 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">
            {tournament.name}
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Format: {tournament.format} · Organized by {tournament.organizer.name}
          </p>

          <div className="mt-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Tournament Overview
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {tournament.description}
            </p>
          </div>

          <div className="mt-6 grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Venue</p>
                <p className="text-sm font-medium text-slate-900">{tournament.venue}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Capacity</p>
                <p className="text-sm font-medium text-slate-900">
                  {tournament.activeRegistrationsCount} / {tournament.maxParticipants}{' '}
                  {tournament.registrationType === 'TEAM' ? 'teams' : 'players'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Registration Window
                </p>
                <p className="text-sm text-slate-800">
                  Opens: {formatDateTime(tournament.registrationStartDate)}
                </p>
                <p className="text-sm text-slate-800">
                  Closes: {formatDateTime(tournament.registrationEndDate)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Event Schedule
                </p>
                <p className="text-sm text-slate-800">
                  Starts: {formatDateTime(tournament.startDate)}
                </p>
                <p className="text-sm text-slate-800">
                  Ends: {formatDateTime(tournament.endDate)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card h-fit p-6">
          <h2 className="text-lg font-bold text-slate-900">Tournament Registration</h2>

          {!user ? (
            <div className="mt-4 space-y-4">
              <p className="text-sm text-slate-600">
                Sign in with a Player account to register for this{' '}
                {tournament.registrationType === 'TEAM' ? 'team' : 'individual'} tournament.
              </p>
              <div className="flex flex-col gap-2">
                <Link to="/login" className="btn-primary w-full">
                  Log in to Register
                </Link>
                <Link to="/register" className="btn-secondary w-full">
                  Create Player Account
                </Link>
              </div>
            </div>
          ) : user.role !== 'PLAYER' ? (
            <p className="mt-3 text-sm text-slate-600">
              Only <strong>PLAYER</strong> accounts can register for tournaments. You are
              signed in as <strong>{user.role}</strong>.
            </p>
          ) : existingRegistration ? (
            <div className="mt-4 space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center gap-2 font-semibold text-emerald-900">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Active Registration Found
              </div>
              <p className="text-sm text-emerald-800">
                Status: <strong>{existingRegistration.status}</strong>
                {existingRegistration.team
                  ? ` (Team: ${existingRegistration.team.name})`
                  : ' (Individual Entry)'}
              </p>
              <Link
                to={`/registrations/${existingRegistration.id}`}
                className="btn-secondary w-full"
              >
                View Registration Details
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {tournament.status !== 'PUBLISHED' && (
                <Alert
                  variant="info"
                  message={`Registrations are closed because tournament status is ${tournament.status}.`}
                />
              )}
              {tournament.status === 'PUBLISHED' && !windowOpen && (
                <Alert
                  variant="warning"
                  message="Registration is currently outside the scheduled registration window."
                />
              )}
              {tournament.status === 'PUBLISHED' && windowOpen && isFull && (
                <Alert
                  variant="warning"
                  message="This tournament has reached maximum participant capacity."
                />
              )}

              {tournament.registrationType === 'INDIVIDUAL' ? (
                <button
                  type="button"
                  disabled={!canAcceptRegistrations || isRegistering}
                  onClick={handleRegisterIndividual}
                  className="btn-primary w-full py-2.5"
                >
                  {isRegistering ? 'Registering...' : 'Register Individually'}
                </button>
              ) : myTeams.length === 0 ? (
                <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm text-slate-700">
                    This is a <strong>Team</strong> tournament. Only a team captain can
                    register a team. You do not captain any teams yet.
                  </p>
                  <Link to="/teams/my" className="btn-primary w-full">
                    Create a Team
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="select-team"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Select Your Captained Team
                    </label>
                    <select
                      id="select-team"
                      value={selectedTeamId}
                      onChange={(e) => setSelectedTeamId(e.target.value)}
                      className="input-field mt-1"
                    >
                      {myTeams.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.name} ({team.members.length} members)
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={!canAcceptRegistrations || isRegistering || !selectedTeamId}
                    onClick={handleRegisterTeam}
                    className="btn-primary w-full py-2.5"
                  >
                    {isRegistering ? 'Registering Team...' : 'Register Team'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {canManage && (
        <section className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Tournament Registrations
              </h2>
              <p className="text-sm text-slate-600">
                All individual and team entries submitted for this tournament.
              </p>
            </div>
          </div>

          <div className="mt-4">
            {loadingRegs ? (
              <LoadingSpinner label="Loading registrations..." />
            ) : registrations.length === 0 ? (
              <EmptyState
                title="No registrations yet"
                description="Participants who register for this tournament will appear here."
              />
            ) : (
              <div className="space-y-4">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Participant</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Registered At</th>
                        <th className="px-4 py-3 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {registrations.map((reg) => (
                        <tr key={reg.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {reg.registrationType === 'TEAM' && reg.team
                              ? `${reg.team.name} (Capt: ${reg.team.captain.name})`
                              : reg.player
                                ? `${reg.player.name} (${reg.player.email})`
                                : '—'}
                          </td>
                          <td className="px-4 py-3">
                            <RegistrationTypeBadge type={reg.registrationType} />
                          </td>
                          <td className="px-4 py-3">
                            <RegistrationStatusBadge status={reg.status} />
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {formatDateTime(reg.createdAt)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link
                              to={`/registrations/${reg.id}`}
                              className="font-semibold text-emerald-700 hover:underline"
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination pagination={regPagination} onPageChange={setRegPage} />
              </div>
            )}
          </div>
        </section>
      )}

      <ConfirmModal
        open={confirmCancelOpen}
        title="Cancel Tournament"
        description={`Are you sure you want to cancel "${tournament.name}"? Cancelled tournaments cannot be published again.`}
        confirmLabel="Yes, Cancel Tournament"
        isSubmitting={actionLoading}
        onConfirm={handleCancelTournament}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </div>
  );
}

