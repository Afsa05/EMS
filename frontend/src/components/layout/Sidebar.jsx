import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  CalendarDays,
  BarChart3,
  Settings,
  UserCircle,
  X,
  Building2,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { MODULE_META } from '../../utils/constants';

const MODULE_ICONS = {
  dashboard: LayoutDashboard,
  users: Users,
  roles: ShieldCheck,
  leaves: CalendarDays,
  reports: BarChart3,
  settings: Settings,
  profile: UserCircle,
};

export default function Sidebar({ mobileOpen, onClose, collapsed, onToggleCollapse }) {
  const { hasPermission, appName, user, pendingLeaveCount } = useAuth();

  const visibleModules = MODULE_META.filter((mod) => hasPermission(mod.key, 'view'));
  const showLeaveBadge =
    hasPermission('leaves', 'view') &&
    hasPermission('leaves', 'edit') &&
    pendingLeaveCount > 0;

  const renderNav = (isCollapsed = false) => (
    <div
      className={`flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-200 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div
        className={`flex items-center h-16 px-4 border-b border-slate-200 dark:border-slate-800 ${
          isCollapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="h-9 w-9 rounded-xl bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white shadow-sm shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white block leading-tight truncate">
                {appName || 'TeamHub'}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Staff Portal
              </span>
            </div>
          )}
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

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {visibleModules.map((mod) => {
          const Icon = MODULE_ICONS[mod.key] || LayoutDashboard;
          const badgeCount = mod.key === 'leaves' && showLeaveBadge ? pendingLeaveCount : 0;

          return (
            <NavLink
              key={mod.key}
              to={mod.path}
              onClick={onClose}
              title={isCollapsed ? mod.label : undefined}
              className={({ isActive }) =>
                `relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isCollapsed ? 'justify-center' : 'justify-between'
                } ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="h-5 w-5 shrink-0" />
                {!isCollapsed && <span className="truncate">{mod.label}</span>}
              </span>
              {badgeCount > 0 && (
                <span
                  className={`${
                    isCollapsed
                      ? 'absolute top-1.5 right-1.5 h-4 min-w-[1rem] px-1 text-[10px]'
                      : 'h-5 min-w-[1.25rem] px-1.5 text-xs'
                  } inline-flex items-center justify-center rounded-full bg-amber-500 text-white font-semibold`}
                  title={`${badgeCount} pending leave request(s)`}
                >
                  {badgeCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
        {!isCollapsed && (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">Signed in as</p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
              {user?.name}
            </p>
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-0.5">
              Role: {user?.role?.name || 'Member'}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4" />
              <span>Collapse Sidebar</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{renderNav(collapsed)}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-50 flex">{renderNav(false)}</div>
        </div>
      )}
    </>
  );
}
