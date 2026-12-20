import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import AuthPage from './pages/AuthPage';
import DiscoverPage from './pages/DiscoverPage';
import EventDetailPage from './pages/EventDetailPage';
import GroupChatPage from './pages/GroupChatPage';
import SchedulePage from './pages/SchedulePage';
import PassportPage from './pages/PassportPage';
import OrganizerPage from './pages/OrganizerPage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading Connect+…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading Connect+…</div>;

  return (
    <div className="app-shell">
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to={user.role === 'organizer' ? '/organizer' : '/'} replace /> : <AuthPage />}
        />
        <Route
          path="*"
          element={
            <>
              <Navbar />
              <main className="main-content">
                <Routes>
                  <Route
                    path="/"
                    element={
                      <ProtectedRoute>
                        <DiscoverPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/events/:id"
                    element={
                      <ProtectedRoute>
                        <EventDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/groups/:groupId"
                    element={
                      <ProtectedRoute>
                        <GroupChatPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/schedule"
                    element={
                      <ProtectedRoute>
                        <SchedulePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/passport"
                    element={
                      <ProtectedRoute>
                        <PassportPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/organizer"
                    element={
                      <ProtectedRoute>
                        <OrganizerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        {user?.role === 'organizer' || user?.role === 'admin' ? (
                          <Navigate to="/organizer" replace />
                        ) : (
                          <Navigate to="/" replace />
                        )}
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
              <footer className="footer">
                <div className="container row-between">
                  <span><strong>Connect+</strong> — From Discovering Events to Actually Belonging</span>
                  <span>Solo-to-Squad · Meetup Pins · Live Pulse · Connect+ Passport</span>
                </div>
              </footer>
            </>
          }
        />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
