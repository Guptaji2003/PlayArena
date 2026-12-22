import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminTournamentsPage } from './pages/AdminTournamentsPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MyRegistrationsPage } from './pages/MyRegistrationsPage';
import { MyTeamsPage } from './pages/MyTeamsPage';
import { OrganizerDashboardPage } from './pages/OrganizerDashboardPage';
import { OrganizerTournamentsPage } from './pages/OrganizerTournamentsPage';
import { PlayerDashboardPage } from './pages/PlayerDashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { RegistrationDetailsPage } from './pages/RegistrationDetailsPage';
import { TeamDetailsPage } from './pages/TeamDetailsPage';
import { TournamentDetailsPage } from './pages/TournamentDetailsPage';
import { TournamentFormPage } from './pages/TournamentFormPage';
import { TournamentsPage } from './pages/TournamentsPage';

export function App() {
  return (
    <AuthProvider>
      <Layout>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />
          <Route path="/tournaments" element={<TournamentsPage />} />
          <Route path="/tournaments/:tournamentId" element={<TournamentDetailsPage />} />

          {/* Player Routes */}
          <Route
            path="/player/dashboard"
            element={
              <ProtectedRoute allowedRoles={['PLAYER']}>
                <PlayerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teams"
            element={<Navigate to="/teams/my" replace />}
          />
          <Route
            path="/teams/my"
            element={
              <ProtectedRoute allowedRoles={['PLAYER']}>
                <MyTeamsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teams/:teamId"
            element={
              <ProtectedRoute allowedRoles={['PLAYER', 'ADMIN']}>
                <TeamDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/registrations"
            element={<Navigate to="/registrations/my" replace />}
          />
          <Route
            path="/registrations/my"
            element={
              <ProtectedRoute allowedRoles={['PLAYER']}>
                <MyRegistrationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/registrations/:registrationId"
            element={
              <ProtectedRoute>
                <RegistrationDetailsPage />
              </ProtectedRoute>
            }
          />

          {/* Organizer Routes */}
          <Route
            path="/organizer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ORGANIZER']}>
                <OrganizerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organizer/tournaments"
            element={
              <ProtectedRoute allowedRoles={['ORGANIZER']}>
                <OrganizerTournamentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organizer/tournaments/new"
            element={
              <ProtectedRoute allowedRoles={['ORGANIZER', 'ADMIN']}>
                <TournamentFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organizer/tournaments/:tournamentId/edit"
            element={
              <ProtectedRoute allowedRoles={['ORGANIZER', 'ADMIN']}>
                <TournamentFormPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/tournaments"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminTournamentsPage />
              </ProtectedRoute>
            }
          />

          {/* Shared Authenticated Route */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </AuthProvider>
  );
}

export default App;

