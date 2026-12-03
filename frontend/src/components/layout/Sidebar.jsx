import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  BarChart3,
  Settings,
  UserCircle,
  X,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { MODULE_META } from '../../utils/constants';

const MODULE_ICONS = {
  dashboard: LayoutDashboard,
  users: Users,
  roles: ShieldCheck,
  reports: BarChart3,
  settings: Settings,
  profile: UserCircle,
};

export default function Sidebar({ mobileOpen, onClose }) {
  const { hasPermission, appName, user } = useAuth();

  const visibleModules = MODULE_META.filter((mod) => hasPermission(mod.key, 'view'));

  const navContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 w-64">
      <div className="flex items-center justify-between h-16 px-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white block leading-tight">
              {appName || 'TeamHub'}
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Staff Portal
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleModules.map((mod) => {
          const Icon = MODULE_ICONS[mod.key] || LayoutDashboard;
          return (
            <NavLink
              key={mod.key}
              to={mod.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span>{mod.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">Signed in as</p>
          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
            {user?.name}
          </p>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-0.5">
            Role: {user?.role?.name || 'Member'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block shrink-0">{navContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-50 flex">{navContent}</div>
        </div>
      )}
    </>
  );
}
