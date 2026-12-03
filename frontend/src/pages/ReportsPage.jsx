import { useCallback, useEffect, useState } from 'react';
import { getReportsApi } from '../api/reportApi';
import { useToast } from '../hooks/useToast';
import { extractApiError } from '../utils/validators';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';

export default function ReportsPage() {
  const toast = useToast();
  const [roleFilter, setRoleFilter] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getReportsApi(roleFilter);
      setReport(res.data);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load reports');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [roleFilter, toast]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const summary = report?.summary || { totalUsers: 0, activeUsers: 0, inactiveUsers: 0 };
  const totalSafe = Math.max(1, summary.totalUsers);
  const activePct = Math.round((summary.activeUsers / totalSafe) * 100);
  const inactivePct = summary.totalUsers === 0 ? 0 : 100 - activePct;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Reports</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Staff breakdown by role, department, and active status.
          </p>
        </div>

        <div className="w-full sm:w-56">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter report by role"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:border-indigo-500 focus:ring-indigo-500/20"
          >
            <option value="">All Roles</option>
            {(report?.roles || []).map((r) => (
              <option key={r._id} value={r._id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-20">
          <Spinner size="lg" label="Generating reports..." />
        </div>
      ) : error ? (
        <Card className="text-center py-10">
          <p className="text-sm text-rose-600 dark:text-rose-400 mb-3">{error}</p>
          <Button onClick={fetchReports}>Retry</Button>
        </Card>
      ) : (
        <>
          <Card>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
              Active vs Inactive Users
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Total Matching Users
                </p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  {summary.totalUsers}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 p-4">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  Active Users
                </p>
                <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                  {summary.activeUsers}{' '}
                  <span className="text-sm font-medium">({summary.totalUsers ? activePct : 0}%)</span>
                </p>
              </div>
              <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/30 p-4">
                <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                  Inactive Users
                </p>
                <p className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-1">
                  {summary.inactiveUsers}{' '}
                  <span className="text-sm font-medium">({inactivePct}%)</span>
                </p>
              </div>
            </div>

            {summary.totalUsers > 0 && (
              <div className="h-3 w-full rounded-full bg-rose-200 dark:bg-rose-900/60 overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full transition-all duration-500"
                  style={{ width: `${activePct}%` }}
                  title={`Active: ${activePct}%`}
                />
              </div>
            )}
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card padding="p-0" className="overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Users by Role
                </h2>
              </div>
              {(report?.usersByRole || []).length === 0 ? (
                <EmptyState title="No role data available" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800">
                        <th className="px-5 py-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                          Role
                        </th>
                        <th className="px-5 py-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 text-right">
                          Active
                        </th>
                        <th className="px-5 py-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 text-right">
                          Inactive
                        </th>
                        <th className="px-5 py-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 text-right">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {report.usersByRole.map((item) => (
                        <tr key={item.roleId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <td className="px-5 py-3.5 text-sm font-medium text-slate-900 dark:text-white">
                            {item.roleName}
                          </td>
                          <td className="px-5 py-3.5 text-sm text-right">
                            <Badge color="emerald">{item.active}</Badge>
                          </td>
                          <td className="px-5 py-3.5 text-sm text-right">
                            <Badge color="rose">{item.inactive}</Badge>
                          </td>
                          <td className="px-5 py-3.5 text-sm font-semibold text-right text-slate-900 dark:text-white">
                            {item.total}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card padding="p-0" className="overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Users by Department
                </h2>
              </div>
              {(report?.usersByDepartment || []).length === 0 ? (
                <EmptyState title="No department data available" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800">
                        <th className="px-5 py-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                          Department
                        </th>
                        <th className="px-5 py-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 text-right">
                          Active
                        </th>
                        <th className="px-5 py-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 text-right">
                          Inactive
                        </th>
                        <th className="px-5 py-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 text-right">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {report.usersByDepartment.map((item) => (
                        <tr
                          key={item.department}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                        >
                          <td className="px-5 py-3.5 text-sm font-medium text-slate-900 dark:text-white">
                            {item.department}
                          </td>
                          <td className="px-5 py-3.5 text-sm text-right">
                            <Badge color="emerald">{item.active}</Badge>
                          </td>
                          <td className="px-5 py-3.5 text-sm text-right">
                            <Badge color="rose">{item.inactive}</Badge>
                          </td>
                          <td className="px-5 py-3.5 text-sm font-semibold text-right text-slate-900 dark:text-white">
                            {item.total}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
