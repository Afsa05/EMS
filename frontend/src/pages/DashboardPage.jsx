import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CalendarPlus,
  Clock,
  ShieldCheck,
  UserCheck,
  UserCircle,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react';
import { getDashboardStatsApi } from '../api/dashboardApi';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractApiError } from '../utils/validators';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import PageHeader from '../components/ui/PageHeader';
import { CardSkeleton } from '../components/ui/Skeleton';

export default function DashboardPage() {
  const { hasPermission, user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getDashboardStatsApi();
      setStats(res.data);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load dashboard statistics');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const statCards = [
    {
      label: 'Total Users',
      value: stats?.totalUsers ?? 0,
      icon: Users,
      iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400',
    },
    {
      label: 'Total Roles',
      value: stats?.totalRoles ?? 0,
      icon: ShieldCheck,
      iconBg: 'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400',
    },
    {
      label: 'Active Users',
      value: stats?.activeUsers ?? 0,
      icon: UserCheck,
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400',
    },
    {
      label: 'Inactive Users',
      value: stats?.inactiveUsers ?? 0,
      icon: UserX,
      iconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400',
    },
  ];

  const total = Math.max(1, stats?.totalUsers || 0);
  const activeCount = stats?.activeUsers || 0;
  const inactiveCount = stats?.inactiveUsers || 0;
  const activePct = Math.round((activeCount / total) * 100);
  const inactivePct = stats?.totalUsers ? 100 - activePct : 0;

  const leaveSummary = stats?.leaveSummary;
  const canViewLeaves = hasPermission('leaves', 'view');
  const canCreateLeaves = hasPermission('leaves', 'create');
  const canReviewLeaves = hasPermission('leaves', 'edit') && canViewLeaves;

  const quickActions = [
    hasPermission('users', 'create') && {
      label: 'Manage Users',
      to: '/users',
      icon: UserPlus,
      desc: 'Add or edit staff members',
    },
    canCreateLeaves && {
      label: 'Apply for Leave',
      to: '/leaves?apply=1',
      icon: CalendarPlus,
      desc: 'Submit a new leave request',
    },
    canReviewLeaves && {
      label: 'Review Leave Requests',
      to: '/leaves?tab=team',
      icon: CalendarDays,
      desc: 'Approve or reject team requests',
    },
    hasPermission('roles', 'view') && {
      label: 'Manage Roles',
      to: '/roles',
      icon: ShieldCheck,
      desc: 'Adjust module permissions',
    },
    hasPermission('reports', 'view') && {
      label: 'View Reports',
      to: '/reports',
      icon: BarChart3,
      desc: 'Department & role breakdowns',
    },
    hasPermission('profile', 'view') && {
      label: 'My Profile',
      to: '/profile',
      icon: UserCircle,
      desc: 'Update details & password',
    },
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle={`Overview of ${user?.role?.name || 'your'} workspace, staff activity, and leave status.`}
        breadcrumbs={[{ label: 'Dashboard' }]}
      />

      {loading ? (
        <div className="space-y-6">
          <CardSkeleton count={4} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="h-56 animate-pulse bg-slate-100/60 dark:bg-slate-900/60" />
            <Card className="h-56 animate-pulse bg-slate-100/60 dark:bg-slate-900/60" />
          </div>
        </div>
      ) : error ? (
        <Card className="text-center py-10">
          <p className="text-sm text-rose-600 dark:text-rose-400 font-medium mb-4">{error}</p>
          <Button onClick={fetchStats}>Retry</Button>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.label} padding="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        {item.label}
                      </p>
                      <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1.5">
                        {item.value}
                      </p>
                    </div>
                    <div
                      className={`h-12 w-12 rounded-2xl flex items-center justify-center ${item.iconBg}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {canViewLeaves && leaveSummary && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {canReviewLeaves && (
                <Card className="flex items-center justify-between gap-4 border-amber-200/80 dark:border-amber-900/50 bg-gradient-to-br from-amber-50/50 to-white dark:from-amber-950/20 dark:to-slate-900">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <Clock className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                        Pending Leave Requests
                      </p>
                      <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                        {leaveSummary.teamPendingCount} awaiting review
                      </p>
                    </div>
                  </div>
                  <Link to="/leaves?tab=team">
                    <Button variant="outline" size="sm">
                      Review
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </Card>
              )}

              <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    My Leave Requests
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-2.5">
                    <Badge color="amber">Pending: {leaveSummary.myCounts?.pending ?? 0}</Badge>
                    <Badge color="emerald">Approved: {leaveSummary.myCounts?.approved ?? 0}</Badge>
                    <Badge color="rose">Rejected: {leaveSummary.myCounts?.rejected ?? 0}</Badge>
                  </div>
                </div>
                <Link to="/leaves">
                  <Button variant="outline" size="sm">
                    View Leaves
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </Card>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <div className="mb-5">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Users by Role
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Distribution of staff members across defined roles
                </p>
              </div>

              <div className="space-y-4">
                {(stats?.usersByRole || []).map((item) => {
                  const pct = Math.round((item.count / total) * 100);
                  return (
                    <div key={item.roleId} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {item.roleName}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          {item.count} {item.count === 1 ? 'user' : 'users'} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card>
              <div className="mb-5">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Active vs Inactive Users
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Account status breakdown across the organization
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="relative h-32 w-32 shrink-0">
                  <svg viewBox="0 0 36 36" className="h-32 w-32 -rotate-90">
                    <circle
                      cx="18"
                      cy="18"
                      r="15.915"
                      fill="transparent"
                      className="stroke-slate-200 dark:stroke-slate-800"
                      strokeWidth="3.5"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="15.915"
                      fill="transparent"
                      className="stroke-emerald-500"
                      strokeWidth="3.5"
                      strokeDasharray={`${activePct} ${100 - activePct}`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-bold text-slate-900 dark:text-white">
                      {activePct}%
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Active</span>
                  </div>
                </div>

                <div className="flex-1 w-full space-y-3">
                  <div className="flex items-center justify-between rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5">
                    <span className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                      Active Accounts
                    </span>
                    <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                      {activeCount} ({activePct}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-slate-100 dark:bg-slate-800/70 px-4 py-2.5">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Inactive Accounts
                    </span>
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      {inactiveCount} ({inactivePct}%)
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {quickActions.length > 0 && (
            <Card>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
                Quick Actions
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {quickActions.map((act) => {
                  const Icon = act.icon;
                  return (
                    <Link
                      key={act.label}
                      to={act.to}
                      className="group flex items-center gap-3.5 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-all"
                    >
                      <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                          {act.label}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {act.desc}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
