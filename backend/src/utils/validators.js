const mongoose = require('mongoose');
const { MODULES, buildPermission } = require('./constants');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s\-().]{7,20}$/;

const isValidEmail = (email) => typeof email === 'string' && EMAIL_REGEX.test(email.trim());

const isValidPhone = (phone) => {
  if (phone === undefined || phone === null || String(phone).trim() === '') {
    return true;
  }
  return PHONE_REGEX.test(String(phone).trim());
};

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const normalizePermissions = (inputPermissions = []) => {
  const map = new Map();
  if (Array.isArray(inputPermissions)) {
    for (const item of inputPermissions) {
      if (item && MODULES.includes(item.module)) {
        map.set(item.module, item);
      }
    }
  }
  return MODULES.map((mod) => buildPermission(mod, map.get(mod) || {}));
};

module.exports = {
  EMAIL_REGEX,
  PHONE_REGEX,
  isValidEmail,
  isValidPhone,
  isValidObjectId,
  normalizePermissions,
};
