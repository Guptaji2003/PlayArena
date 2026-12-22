import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Crown, Edit, Trash2, UserMinus, UserPlus } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import {
  addTeamMemberApi,
  deleteTeamApi,
  getTeamApi,
  removeTeamMemberApi,
  transferTeamCaptainApi,
  updateTeamApi,
} from '../api/teams';
import { Alert } from '../components/ui/Alert';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { Team } from '../types/models';
import { formatDate } from '../utils/format';

export function TeamDetailsPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [team, setTeam] = useState<Team | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  // Edit team state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Add member state
  const [memberEmail, setMemberEmail] = useState('');
  const [addingMember, setAddingMember] = useState(false);

  // Modals & destructive actions
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<{
    playerId: string;
    name: string;
  } | null>(null);
  const [captainCandidate, setCaptainCandidate] = useState<{
    playerId: string;
    name: string;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadTeam = useCallback(async () => {
    if (!teamId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getTeamApi(teamId);
      setTeam(data);
      setEditName(data.name);
      setEditDescription(data.description || '');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

  const isCaptain = Boolean(user && team && team.captainId === user.id);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;
    setFeedback(null);
    if (editName.trim().length < 2) {
      setFeedback({ type: 'error', message: 'Team name must be at least 2 characters.' });
      return;
    }
    setSavingEdit(true);
    try {
      const res = await updateTeamApi(team.id, {
        name: editName.trim(),
        description: editDescription.trim() || null,
      });
      setTeam(res.data.team);
      setIsEditing(false);
      setFeedback({ type: 'success', message: res.message || 'Team updated.' });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;
    setFeedback(null);

    if (!memberEmail.trim() || !memberEmail.includes('@')) {
      setFeedback({ type: 'error', message: 'Please enter a valid player email address.' });
      return;
    }

    setAddingMember(true);
    try {
      const res = await addTeamMemberApi(team.id, { email: memberEmail.trim() });
      setTeam(res.data.team);
      setMemberEmail('');
      setFeedback({ type: 'success', message: res.message || 'Team member added.' });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!team || !memberToRemove) return;
    setFeedback(null);
    setActionBusy(true);
    try {
      const res = await removeTeamMemberApi(team.id, memberToRemove.playerId);
      setTeam(res.data.team);
      setMemberToRemove(null);
      setFeedback({ type: 'success', message: res.message || 'Member removed.' });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
      setMemberToRemove(null);
    } finally {
      setActionBusy(false);
    }
  };

  const handleTransferCaptain = async () => {
    if (!team || !captainCandidate) return;
    setFeedback(null);
    setActionBusy(true);
    try {
      const res = await transferTeamCaptainApi(team.id, captainCandidate.playerId);
      setTeam(res.data.team);
      setCaptainCandidate(null);
      setFeedback({
        type: 'success',
        message: res.message || 'Captaincy transferred successfully.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
      setCaptainCandidate(null);
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteTeam = async () => {
    if (!team) return;
    setFeedback(null);
    setActionBusy(true);
    try {
      await deleteTeamApi(team.id);
      navigate('/teams/my', { replace: true });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
      setConfirmDeleteOpen(false);
    } finally {
      setActionBusy(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner label="Loading team details..." />;
  }

  if (error || !team) {
    return (
      <div className="space-y-4">
        <Link to="/teams/my" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to My Teams
        </Link>
        <Alert variant="error" message={error || 'Team not found.'} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/teams/my" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to My Teams
        </Link>

        {isCaptain && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="btn-secondary"
            >
              <Edit className="h-4 w-4" />
              {isEditing ? 'Cancel Edit' : 'Edit Team'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="btn-danger"
            >
              <Trash2 className="h-4 w-4" />
              Delete Team
            </button>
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

      <div className="card p-6">
        {isEditing && isCaptain ? (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Edit Team Details</h2>
            <div>
              <label htmlFor="edit-team-name" className="block text-sm font-medium text-slate-700">
                Team Name *
              </label>
              <input
                id="edit-team-name"
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label
                htmlFor="edit-team-desc"
                className="block text-sm font-medium text-slate-700"
              >
                Description
              </label>
              <textarea
                id="edit-team-desc"
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="input-field mt-1"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={savingEdit} className="btn-primary">
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : (
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{team.name}</h1>
              {isCaptain && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  <Crown className="h-3.5 w-3.5" />
                  You are Captain
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {team.description || 'No team description provided.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-6 border-t border-slate-100 pt-4 text-sm text-slate-600">
              <span>
                Captain: <strong className="text-slate-900">{team.captain.name}</strong> (
                {team.captain.email})
              </span>
              <span>
                Members: <strong className="text-slate-900">{team.members.length}</strong>
              </span>
              <span>Created: {formatDate(team.createdAt)}</span>
            </div>
          </div>
        )}
      </div>

      {isCaptain && (
        <form onSubmit={handleAddMember} className="card p-6">
          <h2 className="text-lg font-bold text-slate-900">Add Team Member</h2>
          <p className="mt-1 text-sm text-slate-600">
            Add another registered PLAYER account by their email address.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              required
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              placeholder="player@example.com"
              className="input-field flex-1"
            />
            <button type="submit" disabled={addingMember} className="btn-primary">
              <UserPlus className="h-4 w-4" />
              {addingMember ? 'Adding...' : 'Add Member'}
            </button>
          </div>
        </form>
      )}

      <div className="card overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">Team Roster</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3">Player</th>
                <th className="px-6 py-3">Email</th>
                <th className="px-6 py-3">Role in Team</th>
                <th className="px-6 py-3">Joined</th>
                {isCaptain && <th className="px-6 py-3 text-right">Captain Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {team.members.map((member) => {
                const memberIsCaptain = member.playerId === team.captainId;
                return (
                  <tr key={member.id}>
                    <td className="px-6 py-3 font-medium text-slate-900">
                      {member.player.name}
                    </td>
                    <td className="px-6 py-3 text-slate-600">{member.player.email}</td>
                    <td className="px-6 py-3">
                      {memberIsCaptain ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <Crown className="h-3 w-3" />
                          Captain
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-slate-600">Member</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-slate-500">
                      {formatDate(member.createdAt)}
                    </td>
                    {isCaptain && (
                      <td className="px-6 py-3 text-right">
                        {memberIsCaptain ? (
                          <span className="text-xs text-slate-400">
                            Transfer captaincy to remove
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setCaptainCandidate({
                                  playerId: member.playerId,
                                  name: member.player.name,
                                })
                              }
                              className="btn-secondary px-2.5 py-1 text-xs"
                            >
                              Make Captain
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setMemberToRemove({
                                  playerId: member.playerId,
                                  name: member.player.name,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Delete Team"
        description={`Are you sure you want to permanently delete "${team.name}"? Teams with tournament registration history cannot be deleted.`}
        confirmLabel="Delete Team"
        isSubmitting={actionBusy}
        onConfirm={handleDeleteTeam}
        onCancel={() => setConfirmDeleteOpen(false)}
      />

      <ConfirmModal
        open={Boolean(memberToRemove)}
        title="Remove Team Member"
        description={`Remove ${memberToRemove?.name} from ${team.name}?`}
        confirmLabel="Remove Member"
        isSubmitting={actionBusy}
        onConfirm={handleRemoveMember}
        onCancel={() => setMemberToRemove(null)}
      />

      <ConfirmModal
        open={Boolean(captainCandidate)}
        title="Transfer Captaincy"
        description={`Make ${captainCandidate?.name} the new captain of ${team.name}? You will no longer have captain privileges unless transferred back.`}
        confirmLabel="Transfer Captaincy"
        variant="primary"
        isSubmitting={actionBusy}
        onConfirm={handleTransferCaptain}
        onCancel={() => setCaptainCandidate(null)}
      />
    </div>
  );
}

