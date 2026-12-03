import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getFirstAccessibleRoute } from '../utils/permissions';
import Button from '../components/ui/Button';
import ThemeToggle from '../components/ui/ThemeToggle';

export default function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth();
  const homePath = isAuthenticated ? getFirstAccessibleRoute(user) : '/login';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 px-4 py-6">
      <div className="max-w-5xl w-full mx-auto flex justify-end">
        <ThemeToggle />
      </div>
      <div className="flex-1 flex items-center justify-center">
        <div className="max-w-md w-full text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-4">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-rose-600 dark:text-rose-400">
            403 Forbidden
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
            Access Denied
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Your current role does not have permission to view this page. Contact an administrator if
            you believe this is a mistake.
          </p>
          <div className="mt-6">
            <Link to={homePath === '/unauthorized' ? '/login' : homePath}>
              <Button>{isAuthenticated ? 'Return to Dashboard' : 'Go to Login'}</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
