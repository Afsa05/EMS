import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  createUserApi,
  deleteUserApi,
  getUserRoleOptionsApi,
  getUsersApi,
  updateUserApi,
} from '../api/userApi';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { DEPARTMENTS, PAGE_SIZE } from '../utils/constants';
import { extractApiError, extractFieldErrors, isValidEmail, isValidPhone } from '../utils/validators';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmModal from '../components/ui/ConfirmModal';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Pagination from '../components/ui/Pagination';
import Select from '../components/ui/Select';
import Table from '../components/ui/Table';

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  role: '',
  department: 'Engineering',
  phone: '',
  isActive: true,
};

export default function UsersPage() {
  const { user: currentUser, hasPermission } = useAuth();
  const toast = useToast();

  const canCreate = hasPermission('users', 'create');
  const canEdit = hasPermission('users', 'edit');
  const canDelete = hasPermission('users', 'delete');

  const [users, setUsers] = useState([]);
  const [roleOptions, setRoleOptions] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
    pageSize: PAGE_SIZE,
  });

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const loadRoleOptions = async () => {
      try {
        const res = await getUserRoleOptionsApi();
        setRoleOptions(res.data?.roles || []);
      } catch {
        // handled silently if options fail; user table still loads
      }
    };
    loadRoleOptions();
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getUsersApi({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch,
        role: roleFilter,
      });
      setUsers(res.data?.users || []);
      setPagination(
        res.data?.pagination || {
          currentPage: page,
          totalPages: 1,
          totalRecords: 0,
          pageSize: PAGE_SIZE,
        }
      );
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load users');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, roleFilter, toast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSearchChange = (e) => {
    setSearchInput(e.target.value);
    setPage(1);
  };

  const handleRoleFilterChange = (e) => {
    setRoleFilter(e.target.value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput('');
    setRoleFilter('');
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setForm({
      ...INITIAL_FORM,
      role: roleOptions[0]?._id || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (userRow) => {
    setEditingUser(userRow);
    setForm({
      name: userRow.name || '',
      email: userRow.email || '',
      password: '',
      role: userRow.role?._id || '',
      department: userRow.department || 'Engineering',
      phone: userRow.phone || '',
      isActive: Boolean(userRow.isActive),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.name.trim()) {
      errs.name = 'Name is required';
    } else if (form.name.trim().length < 2) {
      errs.name = 'Name must be at least 2 characters';
    }

    if (!form.email.trim()) {
      errs.email = 'Email is required';
    } else if (!isValidEmail(form.email)) {
      errs.email = 'Please enter a valid email address';
    }

    if (!editingUser) {
      if (!form.password) {
        errs.password = 'Password is required';
      } else if (form.password.length < 6) {
        errs.password = 'Password must be at least 6 characters';
      }
    } else if (form.password && form.password.length < 6) {
      errs.password = 'Password must be at least 6 characters';
    }

    if (!form.role) {
      errs.role = 'Role is required';
    }

    if (!isValidPhone(form.phone)) {
      errs.phone = 'Please enter a valid phone number';
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        department: form.department.trim(),
        phone: form.phone.trim(),
        isActive: form.isActive,
      };
      if (form.password) {
        payload.password = form.password;
      }

      if (editingUser) {
        await updateUserApi(editingUser._id, payload);
        toast.success('User updated successfully.');
      } else {
        await createUserApi(payload);
        toast.success('User created successfully.');
        setPage(1);
      }

      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      const msg = extractApiError(err, 'Failed to save user');
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setFormErrors((prev) => ({ ...prev, ...fieldErrs }));
      }
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteUserApi(deleteTarget._id);
      toast.success(`Deleted user "${deleteTarget.name}".`);
      setDeleteTarget(null);
      if (users.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        fetchUsers();
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete user'));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Staff Member',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{row.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => {
        const roleName = row.role?.name || 'Unassigned';
        const color =
          roleName === 'Admin' ? 'indigo' : roleName === 'Manager' ? 'sky' : 'slate';
        return <Badge color={color}>{roleName}</Badge>;
      },
    },
    {
      key: 'department',
      header: 'Department',
      render: (row) => <span>{row.department || '—'}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (row) => <span className="text-slate-600 dark:text-slate-300">{row.phone || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge color={row.isActive ? 'emerald' : 'rose'}>
          {row.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
  ];

  if (canEdit || canDelete) {
    columns.push({
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => {
        const isSelf = row._id === currentUser?._id;
        return (
          <div className="inline-flex items-center justify-end gap-1.5">
            {canEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openEditModal(row)}
                aria-label={`Edit ${row.name}`}
              >
                <Pencil className="h-4 w-4" />
                <span className="hidden sm:inline">Edit</span>
              </Button>
            )}
            {canDelete && (
              <Button
                variant="ghost"
                size="sm"
                disabled={isSelf}
                title={isSelf ? 'You cannot delete your own account' : `Delete ${row.name}`}
                onClick={() => setDeleteTarget(row)}
                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                aria-label={`Delete ${row.name}`}
              >
                <Trash2 className="h-4 w-4" />
                <span className="hidden sm:inline">Delete</span>
              </Button>
            )}
          </div>
        );
      },
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">User Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            View and manage staff accounts, assigned roles, and status.
          </p>
        </div>
        {canCreate && (
          <Button onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Add User
          </Button>
        )}
      </div>

      <Card padding="p-0" className="overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={handleSearchChange}
              placeholder="Search by name or email..."
              aria-label="Search users by name or email"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-9 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:border-indigo-500 focus:ring-indigo-500/20"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="sm:w-52">
            <select
              value={roleFilter}
              onChange={handleRoleFilterChange}
              aria-label="Filter by role"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:border-indigo-500 focus:ring-indigo-500/20"
            >
              <option value="">All Roles</option>
              {roleOptions.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {(searchInput || roleFilter) && (
            <Button variant="outline" size="md" onClick={clearFilters}>
              Reset
            </Button>
          )}
        </div>

        {error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-rose-600 dark:text-rose-400 mb-3">{error}</p>
            <Button onClick={fetchUsers}>Retry</Button>
          </div>
        ) : (
          <>
            <Table
              columns={columns}
              data={users}
              loading={loading}
              emptyTitle="No users found"
              emptyDescription={
                searchInput || roleFilter
                  ? 'Try adjusting your search query or role filter.'
                  : 'Get started by adding your first staff member.'
              }
            />
            <Pagination
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              totalRecords={pagination.totalRecords}
              pageSize={pagination.pageSize}
              onPageChange={setPage}
              disabled={loading}
            />
          </>
        )}
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? 'Edit User' : 'Add New User'}
        subtitle={
          editingUser
            ? 'Update staff member information and role assignment.'
            : 'Create a new staff account with assigned role and permissions.'
        }
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Full Name"
            name="name"
            required
            value={form.name}
            onChange={(e) => {
              setForm({ ...form, name: e.target.value });
              if (formErrors.name) setFormErrors({ ...formErrors, name: '' });
            }}
            error={formErrors.name}
            placeholder="e.g. Jane Doe"
          />

          <Input
            label="Email Address"
            name="email"
            type="email"
            required
            value={form.email}
            onChange={(e) => {
              setForm({ ...form, email: e.target.value });
              if (formErrors.email) setFormErrors({ ...formErrors, email: '' });
            }}
            error={formErrors.email}
            placeholder="jane.doe@teamhub.com"
          />

          <Input
            label={editingUser ? 'New Password (optional)' : 'Password'}
            name="password"
            type="password"
            required={!editingUser}
            value={form.password}
            onChange={(e) => {
              setForm({ ...form, password: e.target.value });
              if (formErrors.password) setFormErrors({ ...formErrors, password: '' });
            }}
            error={formErrors.password}
            hint={
              editingUser
                ? 'Leave blank to keep the current password.'
                : 'Minimum 6 characters.'
            }
            placeholder="••••••••"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Role"
              name="role"
              required
              value={form.role}
              onChange={(e) => {
                setForm({ ...form, role: e.target.value });
                if (formErrors.role) setFormErrors({ ...formErrors, role: '' });
              }}
              error={formErrors.role}
              placeholder="Select a role"
              options={roleOptions.map((r) => ({ value: r._id, label: r.name }))}
            />

            <Select
              label="Department"
              name="department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
            />
          </div>

          <Input
            label="Phone Number"
            name="phone"
            value={form.phone}
            onChange={(e) => {
              setForm({ ...form, phone: e.target.value });
              if (formErrors.phone) setFormErrors({ ...formErrors, phone: '' });
            }}
            error={formErrors.phone}
            placeholder="+1 555-0199"
          />

          <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                Account Active
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Deactivated users cannot log in or use the application.
              </p>
            </div>
            <input
              type="checkbox"
              id="user-isActive"
              checked={form.isActive}
              disabled={editingUser?._id === currentUser?._id}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingUser ? 'Save Changes' : 'Create User'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete User"
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}" (${deleteTarget?.email})? This action cannot be undone.`}
        confirmText="Delete User"
      />
    </div>
  );
}
