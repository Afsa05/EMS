import { useEffect, useState } from 'react';
import { ShieldCheck, UserCheck, UserX, Users } from 'lucide-react';
import { getDashboardStatsApi } from '../api/dashboardApi';
import { extractApiError } from '../utils/validators';
import { useToast } from '../hooks/useToast';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import Button from '../components/ui/Button';

export default function DashboardPage() {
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

  if (loading) {
    return (
      <div className="py-20">
        <Spinner size="lg" label="Loading dashboard..." />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="text-center py-10">
        <p className="text-sm text-rose-600 dark:text-rose-400 font-medium mb-4">{error}</p>
        <Button onClick={fetchStats}>Retry</Button>
      </Card>
    );
  }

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Overview of staff accounts, roles, and activity status.
        </p>
      </div>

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
                <div className={`h-12 w-12 rounded-2xl flex items-center justify-center ${item.iconBg}`}>
                  <Icon className="h-6 w-6" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Users by Role
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Distribution of staff members across defined roles
            </p>
          </div>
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
    </div>
  );
}
