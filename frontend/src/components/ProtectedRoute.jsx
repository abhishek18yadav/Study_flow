import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4" role="status">
        <Logo />
        <span className="h-1 w-32 overflow-hidden rounded-full bg-line">
          <span className="block h-full w-1/2 animate-pulse rounded-full bg-primary" />
        </span>
        <span className="sr-only">Loading your session</span>
      </div>
    );
  }

  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
