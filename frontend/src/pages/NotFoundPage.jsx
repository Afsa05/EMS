import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getFirstAccessibleRoute } from '../utils/permissions';
import Button from '../components/ui/Button';
import ThemeToggle from '../components/ui/ThemeToggle';

export default function NotFoundPage() {
  const { user, isAuthenticated } = useAuth();
  const homePath = isAuthenticated ? getFirstAccessibleRoute(user) : '/login';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 px-4 py-6">
      <div className="max-w-5xl w-full mx-auto flex justify-end">
        <ThemeToggle />
      </div>
      <div className="flex-1 flex items-center justify-center">
        <div className="max-w-md w-full text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
            <FileQuestion className="h-7 w-7" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            404 Not Found
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
            Page Not Found
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            The page you are looking for does not exist or may have been moved.
          </p>
          <div className="mt-6">
            <Link to={homePath}>
              <Button>{isAuthenticated ? 'Back to Home' : 'Go to Login'}</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
