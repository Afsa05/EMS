import { MODULE_META } from './constants';

export const hasPermission = (user, moduleName, action = 'view') => {
  if (!user || !user.role || !Array.isArray(user.role.permissions)) {
    return false;
  }
  const entry = user.role.permissions.find((p) => p.module === moduleName);
  return Boolean(entry && entry[action]);
};

export const getFirstAccessibleRoute = (user) => {
  for (const mod of MODULE_META) {
    if (hasPermission(user, mod.key, 'view')) {
      return mod.path;
    }
  }
  return '/unauthorized';
};
