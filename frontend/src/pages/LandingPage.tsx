import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, ShieldCheck, Trophy, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../utils/format';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-12 py-4">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 px-6 py-14 text-white shadow-sm sm:px-12 lg:py-20">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200">
            <Trophy className="h-3.5 w-3.5" />
            PlayArena Tournament Operations
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
            Organize, Manage, and Compete in Sports Tournaments.
          </h1>
          <p className="mt-4 text-base text-slate-200 sm:text-lg">
            PlayArena connects athletes, team captains, and tournament organizers in one
            unified platform—handling tournament publishing, team rosters, and capacity-safe
            individual or squad registrations.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/tournaments" className="btn-primary px-5 py-2.5 text-base">
              Browse Tournaments
              <ArrowRight className="h-4 w-4" />
            </Link>

            {user ? (
              <Link
                to={getDashboardPath(user.role)}
                className="inline-flex items-center justify-center rounded-lg border border-white/25 bg-white/10 px-5 py-2.5 text-base font-semibold text-white transition-colors hover:bg-white/20"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center rounded-lg border border-white/25 bg-white/10 px-5 py-2.5 text-base font-semibold text-white transition-colors hover:bg-white/20"
                >
                  Create Account
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-base font-semibold text-emerald-200 transition-colors hover:text-white"
                >
                  Log in
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <div className="card p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            For Tournament Organizers
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Draft competitions with validated registration and event windows, publish when
            ready, monitor participant capacity, and review confirmed registrations.
          </p>
        </div>

        <div className="card p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
            <Users className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            For Players & Captains
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Build teams, manage player rosters, register individually or as a captain-led
            squad, and track or cancel active tournament entries cleanly.
          </p>
        </div>

        <div className="card p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Role-Protected & Reliable
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Every registration, capacity limit, team change, and tournament transition is
            enforced on the backend with PostgreSQL transactions and role-based access.
          </p>
        </div>
      </section>
    </div>
  );
}

