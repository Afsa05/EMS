import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getFirstAccessibleRoute } from '../utils/permissions';
import Spinner from '../components/ui/Spinner';

export default function PublicOnlyRoute({ children }) {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Spinner size="lg" label="Checking session..." />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={getFirstAccessibleRoute(user)} replace />;
  }

  return children;
}
