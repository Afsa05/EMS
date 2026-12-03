export const MODULES = ['dashboard', 'users', 'roles', 'reports', 'settings', 'profile', 'leaves'];
export const ACTIONS = ['view', 'create', 'edit', 'delete'];

export const MODULE_META = [
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard' },
  { key: 'users', label: 'User Management', path: '/users' },
  { key: 'roles', label: 'Role Management', path: '/roles' },
  { key: 'leaves', label: 'Leaves', path: '/leaves' },
  { key: 'reports', label: 'Reports', path: '/reports' },
  { key: 'settings', label: 'Settings', path: '/settings' },
  { key: 'profile', label: 'My Profile', path: '/profile' },
];

export const DEPARTMENTS = ['Engineering', 'HR', 'Sales', 'Finance', 'Support', 'Operations'];

export const LEAVE_TYPES = ['Casual', 'Sick', 'Paid', 'Unpaid'];
export const LEAVE_STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled'];

export const PAGE_SIZE = 10;
