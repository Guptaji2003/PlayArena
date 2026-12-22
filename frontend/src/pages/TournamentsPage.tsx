import React, { useCallback, useEffect, useState } from 'react';
import { Filter, Search, Trophy, X } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { listTournamentsApi } from '../api/tournaments';
import { TournamentCard } from '../components/TournamentCard';
import { Alert } from '../components/ui/Alert';
import { EmptyState, LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Pagination } from '../components/ui/Pagination';
import { Pagination as PaginationMeta, RegistrationType, Tournament } from '../types/models';

export function TournamentsPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState('');
  const [sport, setSport] = useState('');
  const [location, setLocation] = useState('');
  const [registrationType, setRegistrationType] = useState<RegistrationType | ''>('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);

  const [appliedFilters, setAppliedFilters] = useState({
    search: '',
    sport: '',
    location: '',
    registrationType: '' as RegistrationType | '',
    date: '',
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTournaments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listTournamentsApi({
        page,
        limit: 9,
        status: 'PUBLISHED',
        search: appliedFilters.search || undefined,
        sport: appliedFilters.sport || undefined,
        location: appliedFilters.location || undefined,
        registrationType: appliedFilters.registrationType || undefined,
        date: appliedFilters.date || undefined,
      });
      setTournaments(data.tournaments);
      setPagination(data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, appliedFilters]);

  useEffect(() => {
    void fetchTournaments();
  }, [fetchTournaments]);

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedFilters({ search, sport, location, registrationType, date });
  };

  const handleResetFilters = () => {
    setSearch('');
    setSport('');
    setLocation('');
    setRegistrationType('');
    setDate('');
    setPage(1);
    setAppliedFilters({
      search: '',
      sport: '',
      location: '',
      registrationType: '',
      date: '',
    });
  };

  const hasFilters = Boolean(
    appliedFilters.search ||
      appliedFilters.sport ||
      appliedFilters.location ||
      appliedFilters.registrationType ||
      appliedFilters.date
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Published Tournaments</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse active sports competitions and view registration availability.
          </p>
        </div>
      </div>

      <form onSubmit={handleApplyFilters} className="card p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="filter-search" className="block text-xs font-medium text-slate-600">
              Search
            </label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="filter-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name or keyword"
                className="input-field pl-9"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-sport" className="block text-xs font-medium text-slate-600">
              Sport
            </label>
            <input
              id="filter-sport"
              type="text"
              value={sport}
              onChange={(e) => setSport(e.target.value)}
              placeholder="e.g. Football, Tennis"
              className="input-field mt-1"
            />
          </div>

          <div>
            <label htmlFor="filter-location" className="block text-xs font-medium text-slate-600">
              Location / Venue
            </label>
            <input
              id="filter-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City or stadium"
              className="input-field mt-1"
            />
          </div>

          <div>
            <label htmlFor="filter-reg-type" className="block text-xs font-medium text-slate-600">
              Entry Type
            </label>
            <select
              id="filter-reg-type"
              value={registrationType}
              onChange={(e) => setRegistrationType(e.target.value as RegistrationType | '')}
              className="input-field mt-1"
            >
              <option value="">All Types</option>
              <option value="INDIVIDUAL">Individual</option>
              <option value="TEAM">Team</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-date" className="block text-xs font-medium text-slate-600">
              Active on Date
            </label>
            <input
              id="filter-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-field mt-1"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          {hasFilters && (
            <button type="button" onClick={handleResetFilters} className="btn-secondary">
              <X className="h-4 w-4" />
              Clear Filters
            </button>
          )}
          <button type="submit" className="btn-primary">
            <Filter className="h-4 w-4" />
            Apply Filters
          </button>
        </div>
      </form>

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}

      {isLoading ? (
        <LoadingSpinner label="Loading tournaments..." />
      ) : tournaments.length === 0 ? (
        <EmptyState
          icon={<Trophy className="h-6 w-6" />}
          title="No published tournaments found"
          description={
            hasFilters
              ? 'No tournaments matched your search criteria. Try clearing or broadening your filters.'
              : 'There are no published tournaments available right now.'
          }
          action={
            hasFilters ? (
              <button type="button" onClick={handleResetFilters} className="btn-secondary">
                Reset Filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {tournaments.map((tournament) => (
              <TournamentCard key={tournament.id} tournament={tournament} />
            ))}
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

