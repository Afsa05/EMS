import { useCallback, useEffect, useState } from 'react';
import { Lock, Pencil, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { createRoleApi, deleteRoleApi, getRolesApi, updateRoleApi } from '../api/roleApi';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { ACTIONS, MODULE_META } from '../utils/constants';
import { extractApiError, extractFieldErrors } from '../utils/validators';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmModal from '../components/ui/ConfirmModal';
import EmptyState from '../components/ui/EmptyState';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import PageHeader from '../components/ui/PageHeader';
import { CardSkeleton } from '../components/ui/Skeleton';

const buildEmptyPermissions = () =>
  MODULE_META.map((mod) => ({
    module: mod.key,
    view: false,
    create: false,
    edit: false,
    delete: false,
  }));

const mergeWithAllModules = (existing = []) => {
  const map = new Map(existing.map((p) => [p.module, p]));
  return MODULE_META.map((mod) => {
    const found = map.get(mod.key);
    return {
      module: mod.key,
      view: Boolean(found?.view),
      create: Boolean(found?.create),
      edit: Boolean(found?.edit),
      delete: Boolean(found?.delete),
    };
  });
};

export default function RolesPage() {
  const { hasPermission, refreshUser } = useAuth();
  const toast = useToast();

  const canCreate = hasPermission('roles', 'create');
  const canEdit = hasPermission('roles', 'edit');
  const canDelete = hasPermission('roles', 'delete');

  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [permissions, setPermissions] = useState(buildEmptyPermissions);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchRoles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getRolesApi();
      setRoles(res.data?.roles || []);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load roles');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  const openCreateModal = () => {
    const emptyPerms = buildEmptyPermissions();
    setEditingRole(null);
    setName('');
    setDescription('');
    setPermissions(emptyPerms);
    setInitialSnapshot(JSON.stringify({ name: '', description: '', permissions: emptyPerms }));
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (role) => {
    const merged = mergeWithAllModules(role.permissions);
    setEditingRole(role);
    setName(role.name || '');
    setDescription(role.description || '');
    setPermissions(merged);
    setInitialSnapshot(
      JSON.stringify({ name: role.name || '', description: role.description || '', permissions: merged })
    );
    setFormErrors({});
    setModalOpen(true);
  };

  const isDirty = modalOpen && JSON.stringify({ name, description, permissions }) !== initialSnapshot;

  const togglePermissionCell = (moduleKey, action) => {
    setPermissions((prev) =>
      prev.map((item) => {
        if (item.module !== moduleKey) return item;
        const nextVal = !item[action];
        if (action !== 'view' && nextVal && !item.view) {
          return { ...item, [action]: nextVal, view: true };
        }
        if (action === 'view' && !nextVal) {
          return { ...item, view: false, create: false, edit: false, delete: false };
        }
        return { ...item, [action]: nextVal };
      })
    );
  };

  const toggleFullRow = (moduleKey) => {
    setPermissions((prev) =>
      prev.map((item) => {
        if (item.module !== moduleKey) return item;
        const allChecked = ACTIONS.every((a) => item[a]);
        const next = !allChecked;
        return { ...item, view: next, create: next, edit: next, delete: next };
      })
    );
  };

  const validateName = (value) => {
    if (!value.trim()) return 'Role name is required';
    if (value.trim().length < 2) return 'Role name must be at least 2 characters';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nameErr = validateName(name);
    setFormErrors(nameErr ? { name: nameErr } : {});
    if (nameErr) return;

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        permissions,
      };

      if (editingRole) {
        await updateRoleApi(editingRole._id, payload);
        toast.success(`Role "${name.trim()}" updated. Permissions applied immediately.`);
      } else {
        await createRoleApi(payload);
        toast.success(`Role "${name.trim()}" created successfully.`);
      }

      setModalOpen(false);
      await Promise.all([fetchRoles(), refreshUser()]);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to save role');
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
      await deleteRoleApi(deleteTarget._id);
      toast.success(`Role "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      fetchRoles();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete role'));
    } finally {
      setDeleting(false);
    }
  };

  const summarizePermissions = (rolePerms = []) => {
    return MODULE_META.map((mod) => {
      const p = rolePerms.find((item) => item.module === mod.key);
      const granted = ACTIONS.filter((a) => p?.[a]);
      return {
        label: mod.label,
        granted,
      };
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Role Management"
        subtitle="Configure roles and module-level permissions. Updates apply immediately."
        breadcrumbs={[{ label: 'Roles' }]}
        actions={
          canCreate && (
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Create Role
            </Button>
          )
        }
      />

      {loading ? (
        <CardSkeleton count={3} />
      ) : error ? (
        <Card className="text-center py-10">
          <p className="text-sm text-rose-600 dark:text-rose-400 mb-3">{error}</p>
          <Button onClick={fetchRoles}>Retry</Button>
        </Card>
      ) : roles.length === 0 ? (
        <Card>
          <EmptyState
            title="No roles found"
            description="Create a role to get started."
            action={
              canCreate && (
                <Button size="sm" onClick={openCreateModal}>
                  <Plus className="h-4 w-4" />
                  Create Role
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {roles.map((role) => {
            const isProtectedAdmin = role.isDefault && role.name === 'Admin';
            const hasAssignedUsers = (role.userCount || 0) > 0;
            const summary = summarizePermissions(role.permissions);

            return (
              <Card key={role._id} className="flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-10 w-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-bold text-slate-900 dark:text-white">
                            {role.name}
                          </h2>
                          {role.isDefault && <Badge color="indigo">Default</Badge>}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                          <Users className="h-3.5 w-3.5" />
                          {role.userCount || 0} {role.userCount === 1 ? 'user' : 'users'} assigned
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 min-h-[2.5rem]">
                    {role.description || 'No description provided.'}
                  </p>

                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Module Access
                    </p>
                    <div className="space-y-1.5">
                      {summary.map((item) => (
                        <div
                          key={item.label}
                          className="flex items-center justify-between text-xs gap-2"
                        >
                          <span className="text-slate-700 dark:text-slate-300 font-medium">
                            {item.label}
                          </span>
                          {item.granted.length === 0 ? (
                            <span className="text-slate-400 dark:text-slate-500">No Access</span>
                          ) : item.granted.length === 4 ? (
                            <Badge color="emerald">Full Access</Badge>
                          ) : (
                            <span className="text-indigo-600 dark:text-indigo-400 font-medium capitalize">
                              {item.granted.join(', ')}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {(canEdit || canDelete) && (
                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {canEdit && (
                      <Button variant="outline" size="sm" onClick={() => openEditModal(role)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit Permissions
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isProtectedAdmin || hasAssignedUsers}
                        title={
                          isProtectedAdmin
                            ? 'The default Admin role cannot be deleted'
                            : hasAssignedUsers
                            ? `Cannot delete role with ${role.userCount} assigned user(s)`
                            : `Delete ${role.name}`
                        }
                        onClick={() => setDeleteTarget(role)}
                        className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        {isProtectedAdmin ? (
                          <Lock className="h-3.5 w-3.5" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        Delete
                      </Button>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        isDirty={isDirty}
        title={editingRole ? `Edit Role: ${editingRole.name}` : 'Create New Role'}
        subtitle="Define role details and tick View, Create, Edit, and Delete permissions per module."
        size="lg"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Role Name"
              name="roleName"
              required
              disabled={editingRole?.isDefault && editingRole?.name === 'Admin'}
              value={name}
              onBlur={() => setFormErrors((prev) => ({ ...prev, name: validateName(name) }))}
              onChange={(e) => {
                const val = e.target.value;
                setName(val);
                if (formErrors.name) setFormErrors({ ...formErrors, name: validateName(val) });
              }}
              error={formErrors.name}
              placeholder="e.g. Supervisor"
            />

            <Input
              label="Description"
              name="roleDescription"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of this role's responsibilities"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Permissions Matrix
            </label>
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                    <th className="px-4 py-2.5 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                      Module
                    </th>
                    {ACTIONS.map((action) => (
                      <th
                        key={action}
                        className="px-3 py-2.5 text-center text-xs font-semibold uppercase text-slate-500 dark:text-slate-400"
                      >
                        {action}
                      </th>
                    ))}
                    <th className="px-3 py-2.5 text-center text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                      All
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {MODULE_META.map((mod) => {
                    const perm = permissions.find((p) => p.module === mod.key) || {};
                    const allChecked = ACTIONS.every((a) => Boolean(perm[a]));

                    return (
                      <tr key={mod.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-200">
                          {mod.label}
                        </td>
                        {ACTIONS.map((action) => (
                          <td key={action} className="px-3 py-3 text-center">
                            <input
                              type="checkbox"
                              aria-label={`${mod.label} ${action}`}
                              checked={Boolean(perm[action])}
                              onChange={() => togglePermissionCell(mod.key, action)}
                              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                        ))}
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`${mod.label} full access`}
                            checked={allChecked}
                            onChange={() => toggleFullRow(mod.key)}
                            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingRole ? 'Update Role' : 'Create Role'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Role"
        message={`Are you sure you want to delete the "${deleteTarget?.name}" role?`}
        confirmText="Delete Role"
      />
    </div>
  );
}
