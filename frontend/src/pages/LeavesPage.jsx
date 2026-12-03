import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Ban,
  CalendarPlus,
  Check,
  Filter,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import {
  applyLeaveApi,
  approveLeaveApi,
  cancelLeaveApi,
  getLeaveSummaryApi,
  getMyLeavesApi,
  getTeamLeavesApi,
  rejectLeaveApi,
} from '../api/leaveApi';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { LEAVE_STATUSES, LEAVE_TYPES, PAGE_SIZE } from '../utils/constants';
import { extractApiError, extractFieldErrors } from '../utils/validators';
import Badge, { StatusBadge } from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmModal from '../components/ui/ConfirmModal';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import PageHeader from '../components/ui/PageHeader';
import Pagination from '../components/ui/Pagination';
import Select from '../components/ui/Select';
import Table from '../components/ui/Table';

const getTodayDateStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatDisplayDate = (iso) => {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

const computeTotalDays = (startStr, endStr) => {
  if (!startStr || !endStr) return 0;
  const start = new Date(`${startStr}T00:00:00Z`);
  const end = new Date(`${endStr}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return 0;
  return Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
};

const INITIAL_APPLY_FORM = {
  leaveType: 'Casual',
  startDate: '',
  endDate: '',
  reason: '',
};

export default function LeavesPage() {
  const { user, hasPermission, refreshLeaveSummary } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const canCreate = hasPermission('leaves', 'create');
  const canEdit = hasPermission('leaves', 'edit');
  const canDelete = hasPermission('leaves', 'delete');
  const canCancelOwn = canDelete || user?.role?.name === 'Manager';

  const initialTab = searchParams.get('tab') === 'team' && canEdit ? 'team' : 'my';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [teamPendingCount, setTeamPendingCount] = useState(0);

  // My Leaves state
  const [myLeaves, setMyLeaves] = useState([]);
  const [myStatus, setMyStatus] = useState('');
  const [myPage, setMyPage] = useState(1);
  const [myPagination, setMyPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
    pageSize: PAGE_SIZE,
  });
  const [myLoading, setMyLoading] = useState(true);
  const [myError, setMyError] = useState('');

  // Team Requests state
  const [teamLeaves, setTeamLeaves] = useState([]);
  const [teamStatus, setTeamStatus] = useState('Pending');
  const [teamSearchInput, setTeamSearchInput] = useState('');
  const debouncedTeamSearch = useDebounce(teamSearchInput, 350);
  const [teamPage, setTeamPage] = useState(1);
  const [teamPagination, setTeamPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
    pageSize: PAGE_SIZE,
  });
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamError, setTeamError] = useState('');

  // Apply modal state
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyForm, setApplyForm] = useState(INITIAL_APPLY_FORM);
  const [applyErrors, setApplyErrors] = useState({});
  const [applying, setApplying] = useState(false);

  // Cancel confirm state
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  // Approve / Reject modal state
  const [reviewModal, setReviewModal] = useState({ open: false, mode: 'approve', leave: null });
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewing, setReviewing] = useState(false);

  const todayStr = useMemo(() => getTodayDateStr(), []);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'team' && canEdit) {
      setActiveTab('team');
    } else if (tabParam === 'my') {
      setActiveTab('my');
    }
    if (searchParams.get('apply') === '1' && canCreate) {
      setApplyForm(INITIAL_APPLY_FORM);
      setApplyErrors({});
      setApplyOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('apply');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, canEdit, canCreate, setSearchParams]);

  const fetchSummaryCount = useCallback(async () => {
    if (!canEdit) return;
    try {
      const res = await getLeaveSummaryApi();
      setTeamPendingCount(res.data?.teamPendingCount || 0);
    } catch {
      // ignore
    }
  }, [canEdit]);

  const fetchMyLeaves = useCallback(async () => {
    setMyLoading(true);
    setMyError('');
    try {
      const res = await getMyLeavesApi({
        page: myPage,
        limit: PAGE_SIZE,
        status: myStatus,
      });
      setMyLeaves(res.data?.leaves || []);
      setMyPagination(
        res.data?.pagination || {
          currentPage: myPage,
          totalPages: 1,
          totalRecords: 0,
          pageSize: PAGE_SIZE,
        }
      );
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load your leave requests');
      setMyError(msg);
      toast.error(msg);
    } finally {
      setMyLoading(false);
    }
  }, [myPage, myStatus, toast]);

  const fetchTeamLeaves = useCallback(async () => {
    if (!canEdit) return;
    setTeamLoading(true);
    setTeamError('');
    try {
      const res = await getTeamLeavesApi({
        page: teamPage,
        limit: PAGE_SIZE,
        status: teamStatus,
        search: debouncedTeamSearch,
      });
      setTeamLeaves(res.data?.leaves || []);
      setTeamPagination(
        res.data?.pagination || {
          currentPage: teamPage,
          totalPages: 1,
          totalRecords: 0,
          pageSize: PAGE_SIZE,
        }
      );
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load team leave requests');
      setTeamError(msg);
      toast.error(msg);
    } finally {
      setTeamLoading(false);
    }
  }, [canEdit, teamPage, teamStatus, debouncedTeamSearch, toast]);

  useEffect(() => {
    fetchMyLeaves();
    fetchSummaryCount();
  }, [fetchMyLeaves, fetchSummaryCount]);

  useEffect(() => {
    if (activeTab === 'team' && canEdit) {
      fetchTeamLeaves();
    }
  }, [activeTab, canEdit, fetchTeamLeaves]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  // Apply Leave Validation
  const validateApplyField = (field, value, currentForm = applyForm) => {
    if (field === 'leaveType') {
      if (!value) return 'Leave type is required';
      return '';
    }
    if (field === 'startDate') {
      if (!value) return 'Start date is required';
      if (value < todayStr) return 'Start date cannot be in the past';
      return '';
    }
    if (field === 'endDate') {
      if (!value) return 'End date is required';
      if (currentForm.startDate && value < currentForm.startDate) {
        return 'End date cannot be before start date';
      }
      return '';
    }
    if (field === 'reason') {
      const trimmed = value.trim();
      if (!trimmed) return 'Reason is required';
      if (trimmed.length < 5) return 'Reason must be at least 5 characters';
      if (trimmed.length > 500) return 'Reason cannot exceed 500 characters';
      return '';
    }
    return '';
  };

  const handleApplyFieldChange = (field, value) => {
    const next = { ...applyForm, [field]: value };
    setApplyForm(next);
    if (applyErrors[field]) {
      setApplyErrors((prev) => ({ ...prev, [field]: validateApplyField(field, value, next) }));
    }
    if (field === 'startDate' && next.endDate && applyErrors.endDate) {
      setApplyErrors((prev) => ({
        ...prev,
        endDate: validateApplyField('endDate', next.endDate, next),
      }));
    }
  };

  const validateApplyAll = () => {
    const errs = {};
    ['leaveType', 'startDate', 'endDate', 'reason'].forEach((f) => {
      const msg = validateApplyField(f, applyForm[f], applyForm);
      if (msg) errs[f] = msg;
    });
    setApplyErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const isApplyDirty =
    applyOpen &&
    (applyForm.startDate !== '' ||
      applyForm.endDate !== '' ||
      applyForm.reason !== '' ||
      applyForm.leaveType !== 'Casual');

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!validateApplyAll()) return;

    setApplying(true);
    try {
      await applyLeaveApi({
        leaveType: applyForm.leaveType,
        startDate: applyForm.startDate,
        endDate: applyForm.endDate,
        reason: applyForm.reason.trim(),
      });
      toast.success('Leave request submitted');
      setApplyOpen(false);
      setApplyForm(INITIAL_APPLY_FORM);
      setMyPage(1);
      await Promise.all([fetchMyLeaves(), fetchSummaryCount(), refreshLeaveSummary()]);
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setApplyErrors((prev) => ({ ...prev, ...fieldErrs }));
      }
      toast.error(extractApiError(err, 'Failed to submit leave request'));
    } finally {
      setApplying(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await cancelLeaveApi(cancelTarget._id);
      toast.success('Leave request cancelled.');
      setCancelTarget(null);
      await Promise.all([fetchMyLeaves(), fetchSummaryCount(), refreshLeaveSummary()]);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to cancel leave request'));
    } finally {
      setCancelling(false);
    }
  };

  const openReviewModal = (mode, leave) => {
    setReviewModal({ open: true, mode, leave });
    setReviewComment('');
    setReviewError('');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    const { mode, leave } = reviewModal;
    if (!leave) return;

    if (mode === 'reject' && !reviewComment.trim()) {
      setReviewError('A comment is required when rejecting a leave request.');
      return;
    }

    setReviewing(true);
    try {
      if (mode === 'approve') {
        await approveLeaveApi(leave._id, reviewComment.trim());
        toast.success(`Approved ${leave.employee?.name || 'staff'}'s leave request.`);
      } else {
        await rejectLeaveApi(leave._id, reviewComment.trim());
        toast.success(`Rejected ${leave.employee?.name || 'staff'}'s leave request.`);
      }
      setReviewModal({ open: false, mode: 'approve', leave: null });
      if (teamLeaves.length === 1 && teamPage > 1) {
        setTeamPage((p) => p - 1);
      } else {
        await fetchTeamLeaves();
      }
      await Promise.all([fetchSummaryCount(), refreshLeaveSummary()]);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to process leave request'));
    } finally {
      setReviewing(false);
    }
  };

  const calculatedDays = computeTotalDays(applyForm.startDate, applyForm.endDate);

  const myColumns = [
    {
      key: 'leaveType',
      header: 'Type',
      render: (row) => <Badge color="indigo">{row.leaveType}</Badge>,
    },
    {
      key: 'dates',
      header: 'Dates',
      render: (row) => (
        <span className="whitespace-nowrap">
          {formatDisplayDate(row.startDate)} – {formatDisplayDate(row.endDate)}
        </span>
      ),
    },
    {
      key: 'totalDays',
      header: 'Days',
      render: (row) => (
        <span className="font-medium">
          {row.totalDays} {row.totalDays === 1 ? 'day' : 'days'}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (row) => (
        <p className="max-w-xs truncate" title={row.reason}>
          {row.reason}
        </p>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'review',
      header: 'Review Details',
      render: (row) =>
        row.reviewedBy || row.reviewComment ? (
          <div className="text-xs space-y-0.5 max-w-xs">
            <p className="font-medium text-slate-700 dark:text-slate-200">
              {row.reviewedBy?.name || 'Reviewer'}
            </p>
            {row.reviewComment && (
              <p className="text-slate-500 dark:text-slate-400 truncate" title={row.reviewComment}>
                {row.reviewComment}
              </p>
            )}
          </div>
        ) : (
          <span className="text-slate-400">—</span>
        ),
    },
  ];

  if (canCancelOwn) {
    myColumns.push({
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) =>
        row.status === 'Pending' ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCancelTarget(row)}
            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
            title="Cancel pending leave request"
          >
            <Ban className="h-4 w-4" />
            Cancel
          </Button>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    });
  }

  const teamColumns = [
    {
      key: 'employee',
      header: 'Employee',
      render: (row) => (
        <div>
          <div className="flex items-center gap-2">
            <p className="font-semibold text-slate-900 dark:text-white">
              {row.employee?.name || 'Unknown'}
            </p>
            {row.employee?.role?.name && <Badge color="slate">{row.employee.role.name}</Badge>}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{row.employee?.email}</p>
        </div>
      ),
    },
    {
      key: 'leaveType',
      header: 'Type',
      render: (row) => <Badge color="indigo">{row.leaveType}</Badge>,
    },
    {
      key: 'dates',
      header: 'Dates',
      render: (row) => (
        <span className="whitespace-nowrap">
          {formatDisplayDate(row.startDate)} – {formatDisplayDate(row.endDate)}
        </span>
      ),
    },
    {
      key: 'totalDays',
      header: 'Days',
      render: (row) => (
        <span className="font-medium">
          {row.totalDays} {row.totalDays === 1 ? 'day' : 'days'}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (row) => (
        <p className="max-w-xs truncate" title={row.reason}>
          {row.reason}
        </p>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) =>
        row.status === 'Pending' ? (
          <div className="inline-flex items-center justify-end gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openReviewModal('approve', row)}
              className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
              title="Approve request"
            >
              <Check className="h-4 w-4" />
              Approve
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openReviewModal('reject', row)}
              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
              title="Reject request"
            >
              <XCircle className="h-4 w-4" />
              Reject
            </Button>
          </div>
        ) : (
          <span className="text-xs text-slate-400">
            {row.reviewedBy?.name ? `By ${row.reviewedBy.name}` : 'Processed'}
          </span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Management"
        subtitle="Apply for time off, track request status, and review team leave requests."
        breadcrumbs={[{ label: 'Leaves' }]}
        actions={
          canCreate && (
            <Button
              onClick={() => {
                setApplyForm(INITIAL_APPLY_FORM);
                setApplyErrors({});
                setApplyOpen(true);
              }}
            >
              <CalendarPlus className="h-4 w-4" />
              Apply for Leave
            </Button>
          )
        }
      />

      {canEdit && (
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => switchTab('my')}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'my'
                ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            My Leaves
          </button>
          <button
            type="button"
            onClick={() => switchTab('team')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'team'
                ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <span>Team Requests</span>
            {teamPendingCount > 0 && (
              <span className="inline-flex items-center justify-center rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-white">
                {teamPendingCount}
              </span>
            )}
          </button>
        </div>
      )}

      {activeTab === 'my' ? (
        <Card padding="p-0" className="overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <select
                value={myStatus}
                onChange={(e) => {
                  setMyStatus(e.target.value);
                  setMyPage(1);
                }}
                aria-label="Filter my leaves by status"
                className="w-48 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:border-indigo-500 focus:ring-indigo-500/20"
              >
                <option value="">All Statuses</option>
                {LEAVE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              {myStatus && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMyStatus('');
                    setMyPage(1);
                  }}
                >
                  Clear Filter
                </Button>
              )}
            </div>

            {myStatus && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Filter className="h-3.5 w-3.5 text-indigo-500" />
                <span>Status:</span>
                <StatusBadge status={myStatus} />
              </div>
            )}
          </div>

          {myError ? (
            <div className="p-8 text-center">
              <p className="text-sm text-rose-600 dark:text-rose-400 mb-3">{myError}</p>
              <Button onClick={fetchMyLeaves}>Retry</Button>
            </div>
          ) : (
            <>
              <Table
                columns={myColumns}
                data={myLeaves}
                loading={myLoading}
                emptyTitle="No leave requests found"
                emptyDescription={
                  myStatus
                    ? 'Try clearing your status filter to see all requests.'
                    : 'You have not submitted any leave requests yet.'
                }
                emptyAction={
                  myStatus ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setMyStatus('');
                        setMyPage(1);
                      }}
                    >
                      Clear Filter
                    </Button>
                  ) : (
                    canCreate && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setApplyForm(INITIAL_APPLY_FORM);
                          setApplyErrors({});
                          setApplyOpen(true);
                        }}
                      >
                        <CalendarPlus className="h-4 w-4" />
                        Apply for Leave
                      </Button>
                    )
                  )
                }
              />
              <Pagination
                currentPage={myPagination.currentPage}
                totalPages={myPagination.totalPages}
                totalRecords={myPagination.totalRecords}
                pageSize={myPagination.pageSize}
                itemLabel="requests"
                onPageChange={setMyPage}
                disabled={myLoading}
              />
            </>
          )}
        </Card>
      ) : (
        <Card padding="p-0" className="overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={teamSearchInput}
                  onChange={(e) => {
                    setTeamSearchInput(e.target.value);
                    setTeamPage(1);
                  }}
                  placeholder="Search by employee name or email..."
                  aria-label="Search team leave requests"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-9 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:border-indigo-500 focus:ring-indigo-500/20"
                />
                {teamSearchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setTeamSearchInput('');
                      setTeamPage(1);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="sm:w-48">
                <select
                  value={teamStatus}
                  onChange={(e) => {
                    setTeamStatus(e.target.value);
                    setTeamPage(1);
                  }}
                  aria-label="Filter team requests by status"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:border-indigo-500 focus:ring-indigo-500/20"
                >
                  <option value="">All Statuses</option>
                  {LEAVE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {(teamSearchInput || teamStatus !== '') && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setTeamSearchInput('');
                    setTeamStatus('');
                    setTeamPage(1);
                  }}
                >
                  Show All
                </Button>
              )}
            </div>

            {(teamSearchInput.trim() || teamStatus) && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Filter className="h-3.5 w-3.5 text-indigo-500" />
                <span>Active filters:</span>
                {teamSearchInput.trim() && (
                  <Badge color="indigo">Employee: &ldquo;{teamSearchInput.trim()}&rdquo;</Badge>
                )}
                {teamStatus && <StatusBadge status={teamStatus} />}
              </div>
            )}
          </div>

          {teamError ? (
            <div className="p-8 text-center">
              <p className="text-sm text-rose-600 dark:text-rose-400 mb-3">{teamError}</p>
              <Button onClick={fetchTeamLeaves}>Retry</Button>
            </div>
          ) : (
            <>
              <Table
                columns={teamColumns}
                data={teamLeaves}
                loading={teamLoading}
                emptyTitle="No team leave requests found"
                emptyDescription="No matching leave requests were found for the current filters."
              />
              <Pagination
                currentPage={teamPagination.currentPage}
                totalPages={teamPagination.totalPages}
                totalRecords={teamPagination.totalRecords}
                pageSize={teamPagination.pageSize}
                itemLabel="requests"
                onPageChange={setTeamPage}
                disabled={teamLoading}
              />
            </>
          )}
        </Card>
      )}

      {/* Apply for Leave Modal */}
      <Modal
        isOpen={applyOpen}
        onClose={() => setApplyOpen(false)}
        isDirty={isApplyDirty}
        title="Apply for Leave"
        subtitle="Select your leave type, dates, and provide a brief reason."
      >
        <form onSubmit={handleApplySubmit} noValidate className="space-y-4">
          <Select
            label="Leave Type"
            name="leaveType"
            required
            value={applyForm.leaveType}
            onChange={(e) => handleApplyFieldChange('leaveType', e.target.value)}
            error={applyErrors.leaveType}
            options={LEAVE_TYPES.map((t) => ({ value: t, label: `${t} Leave` }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Start Date"
              name="startDate"
              type="date"
              required
              min={todayStr}
              value={applyForm.startDate}
              onBlur={() =>
                setApplyErrors((prev) => ({
                  ...prev,
                  startDate: validateApplyField('startDate', applyForm.startDate),
                }))
              }
              onChange={(e) => handleApplyFieldChange('startDate', e.target.value)}
              error={applyErrors.startDate}
            />

            <Input
              label="End Date"
              name="endDate"
              type="date"
              required
              min={applyForm.startDate || todayStr}
              value={applyForm.endDate}
              onBlur={() =>
                setApplyErrors((prev) => ({
                  ...prev,
                  endDate: validateApplyField('endDate', applyForm.endDate),
                }))
              }
              onChange={(e) => handleApplyFieldChange('endDate', e.target.value)}
              error={applyErrors.endDate}
            />
          </div>

          {calculatedDays > 0 && (
            <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900/60 px-4 py-2.5 flex items-center justify-between text-sm">
              <span className="text-indigo-700 dark:text-indigo-300 font-medium">
                Total Leave Duration
              </span>
              <span className="font-bold text-indigo-800 dark:text-indigo-200">
                {calculatedDays} {calculatedDays === 1 ? 'day' : 'days'}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="leave-reason"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Reason <span className="text-rose-500">*</span>
              </label>
              <span className="text-xs text-slate-400">
                {applyForm.reason.trim().length}/500
              </span>
            </div>
            <textarea
              id="leave-reason"
              name="reason"
              rows={3}
              value={applyForm.reason}
              onBlur={() =>
                setApplyErrors((prev) => ({
                  ...prev,
                  reason: validateApplyField('reason', applyForm.reason),
                }))
              }
              onChange={(e) => handleApplyFieldChange('reason', e.target.value)}
              placeholder="Briefly describe the reason for your leave (5–500 characters)..."
              className={`w-full rounded-lg border px-3.5 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                applyErrors.reason
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-300 dark:border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/20'
              }`}
            />
            {applyErrors.reason && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {applyErrors.reason}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setApplyOpen(false)} disabled={applying}>
              Cancel
            </Button>
            <Button type="submit" loading={applying}>
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>

      {/* Cancel Confirm Modal */}
      <ConfirmModal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        loading={cancelling}
        title="Cancel Leave Request"
        message={`Are you sure you want to cancel your ${cancelTarget?.leaveType || ''} leave request (${formatDisplayDate(cancelTarget?.startDate)} – ${formatDisplayDate(cancelTarget?.endDate)})?`}
        confirmText="Cancel Request"
      />

      {/* Approve / Reject Modal */}
      <Modal
        isOpen={reviewModal.open}
        onClose={() => setReviewModal({ open: false, mode: 'approve', leave: null })}
        isDirty={reviewComment.trim().length > 0}
        title={
          reviewModal.mode === 'approve' ? 'Approve Leave Request' : 'Reject Leave Request'
        }
        subtitle={
          reviewModal.leave
            ? `${reviewModal.leave.employee?.name} • ${reviewModal.leave.leaveType} (${reviewModal.leave.totalDays} day${reviewModal.leave.totalDays === 1 ? '' : 's'})`
            : ''
        }
        size="sm"
      >
        <form onSubmit={handleReviewSubmit} noValidate className="space-y-4">
          {reviewModal.leave && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3.5 text-xs space-y-1">
              <p className="text-slate-500 dark:text-slate-400">
                Dates:{' '}
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {formatDisplayDate(reviewModal.leave.startDate)} –{' '}
                  {formatDisplayDate(reviewModal.leave.endDate)}
                </span>
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Reason:{' '}
                <span className="text-slate-700 dark:text-slate-200">
                  {reviewModal.leave.reason}
                </span>
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="review-comment"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              {reviewModal.mode === 'reject' ? (
                <>
                  Rejection Reason <span className="text-rose-500">*</span>
                </>
              ) : (
                'Comment (Optional)'
              )}
            </label>
            <textarea
              id="review-comment"
              rows={3}
              value={reviewComment}
              onChange={(e) => {
                setReviewComment(e.target.value);
                if (reviewError && e.target.value.trim()) setReviewError('');
              }}
              placeholder={
                reviewModal.mode === 'reject'
                  ? 'Explain why this request is being rejected...'
                  : 'Optional note for the employee...'
              }
              className={`w-full rounded-lg border px-3.5 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                reviewError
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-300 dark:border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/20'
              }`}
            />
            {reviewError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{reviewError}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setReviewModal({ open: false, mode: 'approve', leave: null })}
              disabled={reviewing}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={reviewModal.mode === 'approve' ? 'primary' : 'danger'}
              loading={reviewing}
            >
              {reviewModal.mode === 'approve' ? 'Confirm Approve' : 'Confirm Reject'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
