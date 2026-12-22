import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Calendar,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Shield,
  Trophy,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from './ui/StatusBadge';
import { getDashboardPath } from '../utils/format';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

function getNavItems(role: 'PLAYER' | 'ORGANIZER' | 'ADMIN'): NavItem[] {
  switch (role) {
    case 'PLAYER':
      return [
        {
          to: '/player/dashboard',
          label: 'Dashboard',
          icon: <LayoutDashboard className="h-4 w-4" />,
        },
        {
          to: '/tournaments',
          label: 'Browse Tournaments',
          icon: <Trophy className="h-4 w-4" />,
        },
        {
          to: '/registrations/my',
          label: 'My Registrations',
          icon: <ClipboardList className="h-4 w-4" />,
        },
        {
          to: '/teams/my',
          label: 'My Teams',
          icon: <Users className="h-4 w-4" />,
        },
        {
          to: '/profile',
          label: 'Profile',
          icon: <UserIcon className="h-4 w-4" />,
        },
      ];
    case 'ORGANIZER':
      return [
        {
          to: '/organizer/dashboard',
          label: 'Dashboard',
          icon: <LayoutDashboard className="h-4 w-4" />,
        },
        {
          to: '/organizer/tournaments',
          label: 'My Tournaments',
          icon: <Calendar className="h-4 w-4" />,
        },
        {
          to: '/organizer/tournaments/new',
          label: 'Create Tournament',
          icon: <PlusCircle className="h-4 w-4" />,
        },
        {
          to: '/profile',
          label: 'Profile',
          icon: <UserIcon className="h-4 w-4" />,
        },
      ];
    case 'ADMIN':
      return [
        {
          to: '/admin/dashboard',
          label: 'Dashboard',
          icon: <Shield className="h-4 w-4" />,
        },
        {
          to: '/admin/users',
          label: 'Users',
          icon: <Users className="h-4 w-4" />,
        },
        {
          to: '/admin/tournaments',
          label: 'Tournaments',
          icon: <Trophy className="h-4 w-4" />,
        },
        {
          to: '/profile',
          label: 'Profile',
          icon: <UserIcon className="h-4 w-4" />,
        },
      ];
  }
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = user ? getNavItems(user.role) : [];

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              to={user ? getDashboardPath(user.role) : '/'}
              className="flex items-center gap-2.5 font-bold tracking-tight text-slate-900"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm">
                <Trophy className="h-5 w-5" />
              </span>
              <span className="text-lg">PlayArena</span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {user ? (
                navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`
                    }
                  >
                    {item.icon}
                    {item.label}
                  </NavLink>
                ))
              ) : (
                <NavLink
                  to="/tournaments"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Trophy className="h-4 w-4" />
                  Browse Tournaments
                </NavLink>
              )}
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                  <span className="max-w-[140px] truncate text-sm font-medium text-slate-800">
                    {user.name}
                  </span>
                  <RoleBadge role={user.role} />
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-secondary px-3 py-1.5 text-slate-700"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary px-3.5 py-1.5">
                  Log in
                </Link>
                <Link to="/register" className="btn-primary px-3.5 py-1.5">
                  Create Account
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            {user ? (
              <div className="space-y-1">
                <div className="mb-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="truncate text-sm font-semibold text-slate-800">
                    {user.name}
                  </span>
                  <RoleBadge role={user.role} />
                </div>
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`
                    }
                  >
                    {item.icon}
                    {item.label}
                  </NavLink>
                ))}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <NavLink
                  to="/tournaments"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Trophy className="h-4 w-4" />
                  Browse Tournaments
                </NavLink>
                <div className="flex gap-2 pt-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary flex-1"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary flex-1"
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p className="font-medium text-slate-600">
            PlayArena — Sports Tournament Management Platform
          </p>
          <p>Phase 1: Core Tournament, Team & Registration Engine</p>
        </div>
      </footer>
    </div>
  );
}

