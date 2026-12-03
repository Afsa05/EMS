import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Building2, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { MODULE_META } from '../utils/constants';
import { getFirstAccessibleRoute, hasPermission } from '../utils/permissions';
import { extractApiError, extractFieldErrors, isValidEmail } from '../utils/validators';
import Button from '../components/ui/Button';
import ThemeToggle from '../components/ui/ThemeToggle';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@teamhub.com', password: 'Password@123' },
  { label: 'Manager', email: 'manager@teamhub.com', password: 'Password@123' },
  { label: 'Employee', email: 'employee@teamhub.com', password: 'Password@123' },
];

export default function LoginPage() {
  const { login, appName } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateField = (field, value) => {
    if (field === 'email') {
      if (!value.trim()) return 'Email is required';
      if (!isValidEmail(value)) return 'Please enter a valid email address';
      return '';
    }
    if (field === 'password') {
      if (!value.trim()) return 'Password is required';
      return '';
    }
    return '';
  };

  const handleBlur = (field, value) => {
    const msg = validateField(field, value);
    setErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const validateAll = () => {
    const nextErrors = {};
    const emailErr = validateField('email', email);
    const passErr = validateField('password', password);
    if (emailErr) nextErrors.email = emailErr;
    if (passErr) nextErrors.password = passErr;
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const resolveDestination = (loggedInUser) => {
    const intendedPath = location.state?.from?.pathname;
    if (intendedPath && intendedPath !== '/login' && intendedPath !== '/unauthorized') {
      const mod = MODULE_META.find((m) => intendedPath.startsWith(m.path));
      if (mod && hasPermission(loggedInUser, mod.key, 'view')) {
        return `${intendedPath}${location.state?.from?.search || ''}`;
      }
    }
    return getFirstAccessibleRoute(loggedInUser);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validateAll()) return;

    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${loggedInUser.name}!`);
      navigate(resolveDestination(loggedInUser), { replace: true });
    } catch (err) {
      const msg = extractApiError(err, 'Invalid email or password');
      setServerError(msg);
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setErrors(fieldErrs);
      }
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setErrors({});
    setServerError('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 px-4 py-6">
      <div className="w-full max-w-6xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </div>
          <span className="font-bold text-lg text-slate-900 dark:text-white">
            {appName || 'TeamHub'}
          </span>
        </div>
        <ThemeToggle />
      </div>

      <div className="flex-1 flex items-center justify-center py-8">
        <div className="w-full max-w-md space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-8 shadow-xl shadow-slate-900/5 dark:shadow-black/30">
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Sign in to {appName || 'TeamHub'}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                Enter your staff credentials to access your portal
              </p>
            </div>

            {serverError && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-rose-200 dark:border-rose-800/80 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300"
              >
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onBlur={() => handleBlur('email', email)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEmail(val);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: validateField('email', val) }));
                    }}
                    placeholder="you@teamhub.com"
                    className={`w-full rounded-lg border pl-10 pr-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      errors.email
                        ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-300 dark:border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/20'
                    }`}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errors.email}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onBlur={() => handleBlur('password', password)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPassword(val);
                      if (errors.password) setErrors((prev) => ({ ...prev, password: validateField('password', val) }));
                    }}
                    placeholder="Enter your password"
                    className={`w-full rounded-lg border pl-10 pr-10 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      errors.password
                        ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-300 dark:border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/20'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {errors.password}
                  </p>
                )}
              </div>

              <Button type="submit" loading={submitting} className="w-full py-2.5 mt-2">
                Sign In
              </Button>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5 text-center">
              Quick Demo Credentials
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => fillDemo(acc)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:border-indigo-500 dark:hover:text-indigo-300 transition-colors"
                >
                  {acc.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 mt-2">
              Password for demo accounts: <code className="font-mono">Password@123</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
