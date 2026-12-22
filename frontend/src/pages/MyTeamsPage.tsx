import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, PlusCircle, Search, Users } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { createTeamApi, listMyTeamsApi } from '../api/teams';
import { Alert } from '../components/ui/Alert';
import { EmptyState, LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Pagination } from '../components/ui/Pagination';
import { useAuth } from '../context/AuthContext';
import { Pagination as PaginationMeta, Team } from '../types/models';

export function MyTeamsPage() {
  const { user } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create team form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const loadTeams = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listMyTeamsApi({
        page,
        limit: 12,
        search: searchQuery || undefined,
      });
      setTeams(data.teams);
      setPagination(data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, searchQuery]);

  useEffect(() => {
    void loadTeams();
  }, [loadTeams]);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (name.trim().length < 2) {
      setFeedback({ type: 'error', message: 'Team name must be at least 2 characters.' });
      return;
    }

    setIsCreating(true);
    try {
      const res = await createTeamApi({
        name: name.trim(),
        description: description.trim() || undefined,
      });
      setName('');
      setDescription('');
      setShowCreateForm(false);
      setFeedback({
        type: 'success',
        message: res.message || `Team "${res.data.team.name}" created.`,
      });
      await loadTeams();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setIsCreating(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Teams</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create teams, manage squad members, and use captained teams for tournament entries.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((prev) => !prev)}
          className="btn-primary"
        >
          <PlusCircle className="h-4 w-4" />
          {showCreateForm ? 'Close Form' : 'Create Team'}
        </button>
      </div>

      {feedback && (
        <Alert
          variant={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {showCreateForm && (
        <form onSubmit={handleCreateTeam} className="card space-y-4 p-6">
          <h2 className="text-lg font-bold text-slate-900">Create a New Team</h2>
          <div>
            <label htmlFor="team-name" className="block text-sm font-medium text-slate-700">
              Team Name *
            </label>
            <input
              id="team-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Northside Strikers"
              className="input-field mt-1"
            />
          </div>

          <div>
            <label
              htmlFor="team-description"
              className="block text-sm font-medium text-slate-700"
            >
              Description
            </label>
            <textarea
              id="team-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional team bio, sport focus, or notes"
              className="input-field mt-1"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={isCreating} className="btn-primary">
              {isCreating ? 'Creating...' : 'Create Team'}
            </button>
          </div>
        </form>
      )}

      <form onSubmit={handleSearchSubmit} className="card flex flex-wrap gap-2 p-4">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search my teams by name..."
            className="input-field pl-9"
          />
        </div>
        <button type="submit" className="btn-secondary">
          Search
        </button>
      </form>

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}

      {isLoading ? (
        <LoadingSpinner label="Loading your teams..." />
      ) : teams.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No teams found"
          description="You do not belong to any teams yet. Create a team to become captain and add players."
          action={
            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="btn-primary"
            >
              <PlusCircle className="h-4 w-4" />
              Create Your First Team
            </button>
          }
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {teams.map((team) => {
              const isCaptain = team.captainId === user?.id;
              return (
                <div key={team.id} className="card flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{team.name}</h3>
                      {isCaptain && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <Crown className="h-3 w-3" />
                          Captain
                        </span>
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                      {team.description || 'No description provided.'}
                    </p>
                    <div className="mt-4 space-y-1 text-xs text-slate-500">
                      <p>Captain: {team.captain.name}</p>
                      <p>
                        Members: {team.members.length} · Active entries:{' '}
                        {team._count?.registrations ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <Link to={`/teams/${team.id}`} className="btn-secondary w-full">
                      View & Manage Team
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

