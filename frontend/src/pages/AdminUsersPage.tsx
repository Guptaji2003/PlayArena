import React, { useCallback, useEffect, useState } from 'react';
import { Filter, Search, Users } from 'lucide-react';
import { listAdminUsersApi } from '../api/admin';
import { getErrorMessage } from '../api/client';
import { Alert } from '../components/ui/Alert';
import { EmptyState, LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Pagination } from '../components/ui/Pagination';
import { RoleBadge } from '../components/ui/StatusBadge';
import { Pagination as PaginationMeta, Role, User } from '../types/models';
import { formatDate } from '../utils/format';

export function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<Role | ''>('');
  const [applied, setApplied] = useState({ search: '', role: '' as Role | '' });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listAdminUsersApi({
        page,
        limit: 20,
        search: applied.search || undefined,
        role: applied.role || undefined,
      });
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, applied]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setApplied({ search: search.trim(), role });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Users</h1>
        <p className="mt-1 text-sm text-slate-600">
          Inspect registered players, organizers, and administrator accounts.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="input-field pl-9"
          />
        </div>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as Role | '')}
          className="input-field"
        >
          <option value="">All Roles</option>
          <option value="PLAYER">Player</option>
          <option value="ORGANIZER">Organizer</option>
          <option value="ADMIN">Admin</option>
        </select>
        <button type="submit" className="btn-primary">
          <Filter className="h-4 w-4" />
          Apply Filters
        </button>
      </form>

      {error && <Alert variant="error" message={error} onDismiss={() => setError(null)} />}

      {isLoading ? (
        <LoadingSpinner label="Loading platform users..." />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No users matched"
          description="Try adjusting your search or role filter."
        />
      ) : (
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Email</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-medium text-slate-900">{u.name}</td>
                      <td className="px-5 py-3 text-slate-600">{u.email}</td>
                      <td className="px-5 py-3">
                        <RoleBadge role={u.role} />
                      </td>
                      <td className="px-5 py-3 text-slate-500">{formatDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}

