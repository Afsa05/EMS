import { useCallback, useEffect, useState } from 'react';
import { Filter } from 'lucide-react';
import { getReportsApi } from '../api/reportApi';
import { useToast } from '../hooks/useToast';
import { extractApiError } from '../utils/validators';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import PageHeader from '../components/ui/PageHeader';
import { CardSkeleton, TableSkeleton } from '../components/ui/Skeleton';
import Table from '../components/ui/Table';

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

  const selectedRoleName = (report?.roles || []).find((r) => r._id === roleFilter)?.name;

  const roleColumns = [
    {
      key: 'roleName',
      header: 'Role',
      render: (row) => <span className="font-medium text-slate-900 dark:text-white">{row.roleName}</span>,
    },
    {
      key: 'active',
      header: 'Active',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => <Badge color="emerald">{row.active}</Badge>,
    },
    {
      key: 'inactive',
      header: 'Inactive',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => <Badge color="slate">{row.inactive}</Badge>,
    },
    {
      key: 'total',
      header: 'Total',
      headerClassName: 'text-right',
      cellClassName: 'text-right font-semibold text-slate-900 dark:text-white',
    },
  ];

  const deptColumns = [
    {
      key: 'department',
      header: 'Department',
      render: (row) => <span className="font-medium text-slate-900 dark:text-white">{row.department}</span>,
    },
    {
      key: 'active',
      header: 'Active',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => <Badge color="emerald">{row.active}</Badge>,
    },
    {
      key: 'inactive',
      header: 'Inactive',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => <Badge color="slate">{row.inactive}</Badge>,
    },
    {
      key: 'total',
      header: 'Total',
      headerClassName: 'text-right',
      cellClassName: 'text-right font-semibold text-slate-900 dark:text-white',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Staff breakdown by role, department, and active status."
        breadcrumbs={[{ label: 'Reports' }]}
        actions={
          <div className="flex items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter report by role"
              className="w-48 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:border-indigo-500 focus:ring-indigo-500/20"
            >
              <option value="">All Roles</option>
              {(report?.roles || []).map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>
            {roleFilter && (
              <Button variant="outline" size="md" onClick={() => setRoleFilter('')}>
                Clear
              </Button>
            )}
          </div>
        }
      />

      {selectedRoleName && (
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Filter className="h-3.5 w-3.5 text-indigo-500" />
          <span>Showing report data filtered by role:</span>
          <Badge color="indigo">{selectedRoleName}</Badge>
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <CardSkeleton count={3} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card padding="p-0">
              <TableSkeleton rows={4} cols={4} />
            </Card>
            <Card padding="p-0">
              <TableSkeleton rows={4} cols={4} />
            </Card>
          </div>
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
                  <span className="text-sm font-medium">
                    ({summary.totalUsers ? activePct : 0}%)
                  </span>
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
              <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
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
              <Table
                columns={roleColumns}
                data={report?.usersByRole || []}
                keyField="roleId"
                emptyTitle="No role data available"
              />
            </Card>

            <Card padding="p-0" className="overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Users by Department
                </h2>
              </div>
              <Table
                columns={deptColumns}
                data={report?.usersByDepartment || []}
                keyField="department"
                emptyTitle="No department data available"
              />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
