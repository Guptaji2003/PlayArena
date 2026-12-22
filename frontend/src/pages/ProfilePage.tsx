import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Save } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { getMyProfileApi, updateMyProfileApi } from '../api/users';
import { Alert } from '../components/ui/Alert';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { RoleBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/format';

export function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      try {
        const profile = await getMyProfileApi();
        if (!active) return;
        setUser(profile);
        setName(profile.name);
        setEmail(profile.email);
      } catch (err) {
        if (active) setFeedback({ type: 'error', message: getErrorMessage(err) });
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [setUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (name.trim().length < 2) {
      setFeedback({ type: 'error', message: 'Name must be at least 2 characters long.' });
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setFeedback({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }

    if (newPassword && !currentPassword) {
      setFeedback({
        type: 'error',
        message: 'Current password is required to set a new password.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const res = await updateMyProfileApi({
        name: name.trim(),
        email: email.trim(),
        ...(newPassword
          ? { currentPassword, newPassword }
          : {}),
      });
      setUser(res.data.user);
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({
        type: 'success',
        message: res.message || 'Profile updated successfully.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (isLoading) {
    return <LoadingSpinner label="Loading your profile..." />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">{user?.name}</h1>
            {user && <RoleBadge role={user.role} />}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Member since {user ? formatDate(user.createdAt) : '—'}
          </p>
        </div>

        <button type="button" onClick={handleLogout} className="btn-secondary">
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>

      {feedback && (
        <Alert
          variant={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <form onSubmit={handleSubmit} className="card space-y-5 p-6">
        <h2 className="text-lg font-bold text-slate-900">Account Details</h2>

        <div>
          <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700">
            Full Name
          </label>
          <input
            id="profile-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-field mt-1"
          />
        </div>

        <div>
          <label htmlFor="profile-email" className="block text-sm font-medium text-slate-700">
            Email Address
          </label>
          <input
            id="profile-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field mt-1"
          />
        </div>

        <div>
          <label htmlFor="profile-role" className="block text-sm font-medium text-slate-700">
            Assigned Role (Read-Only)
          </label>
          <input
            id="profile-role"
            type="text"
            readOnly
            disabled
            value={user?.role || ''}
            className="input-field mt-1"
          />
        </div>

        <div className="border-t border-slate-200 pt-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Change Password (Optional)
          </h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-curr-pw"
                className="block text-xs font-medium text-slate-600"
              >
                Current Password
              </label>
              <input
                id="profile-curr-pw"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label
                htmlFor="profile-new-pw"
                className="block text-xs font-medium text-slate-600"
              >
                New Password
              </label>
              <input
                id="profile-new-pw"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower & digit"
                className="input-field mt-1"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={isSaving} className="btn-primary">
            <Save className="h-4 w-4" />
            {isSaving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}

