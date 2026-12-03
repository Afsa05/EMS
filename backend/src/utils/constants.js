const MODULES = ['dashboard', 'users', 'roles', 'reports', 'settings', 'profile'];
const ACTIONS = ['view', 'create', 'edit', 'delete'];

const MODULE_LABELS = {
  dashboard: 'Dashboard',
  users: 'User Management',
  roles: 'Role Management',
  reports: 'Reports',
  settings: 'Settings',
  profile: 'My Profile',
};

const DEPARTMENTS = ['Engineering', 'HR', 'Sales', 'Finance', 'Support', 'Operations'];

const buildPermission = (module, perms = {}) => ({
  module,
  view: Boolean(perms.view),
  create: Boolean(perms.create),
  edit: Boolean(perms.edit),
  delete: Boolean(perms.delete),
});

const fullAccess = (module) =>
  buildPermission(module, { view: true, create: true, edit: true, delete: true });

const viewOnly = (module) =>
  buildPermission(module, { view: true, create: false, edit: false, delete: false });

const noAccess = (module) =>
  buildPermission(module, { view: false, create: false, edit: false, delete: false });

const DEFAULT_ROLES = [
  {
    name: 'Admin',
    description: 'HR or IT administrator with full system management access.',
    isDefault: true,
    permissions: [
      viewOnly('dashboard'),
      fullAccess('users'),
      fullAccess('roles'),
      fullAccess('reports'),
      fullAccess('settings'),
      fullAccess('profile'),
    ],
  },
  {
    name: 'Manager',
    description: 'Team lead with read-only access to users and reports.',
    isDefault: true,
    permissions: [
      viewOnly('dashboard'),
      viewOnly('users'),
      noAccess('roles'),
      viewOnly('reports'),
      noAccess('settings'),
      fullAccess('profile'),
    ],
  },
  {
    name: 'Employee',
    description: 'Regular staff member with dashboard and own profile access.',
    isDefault: true,
    permissions: [
      viewOnly('dashboard'),
      noAccess('users'),
      noAccess('roles'),
      noAccess('reports'),
      noAccess('settings'),
      fullAccess('profile'),
    ],
  },
];

module.exports = {
  MODULES,
  ACTIONS,
  MODULE_LABELS,
  DEPARTMENTS,
  DEFAULT_ROLES,
  buildPermission,
};
