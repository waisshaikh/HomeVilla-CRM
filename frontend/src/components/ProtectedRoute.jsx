import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useContexts';

export default function ProtectedRoute({ children, permissions = [] }) {
  const { isAuthenticated, loading, hasPermission, getHomePath } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--hv-bg)] text-[var(--hv-text-muted)] text-xs">
        Loading workspace...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (permissions.length > 0 && !hasPermission(...permissions)) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="h-10 w-10 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mb-3">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <p className="text-sm font-semibold text-[var(--hv-text)]">Access Restricted</p>
        <p className="text-xs text-[var(--hv-text-muted)] mt-1 max-w-xs">
          Your role does not have permission to open this module.
        </p>
        <Link
          to={getHomePath()}
          className="mt-4 inline-flex h-8 items-center rounded-lg bg-[var(--hv-accent)] px-3.5 text-xs font-medium text-white hover:bg-[var(--hv-accent-hover)]"
        >
          Back to Workspace
        </Link>
      </div>
    );
  }

  return children;
}
