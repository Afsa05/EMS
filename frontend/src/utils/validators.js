const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s\-().]{7,20}$/;

export const isValidEmail = (email) => typeof email === 'string' && EMAIL_REGEX.test(email.trim());

export const isValidPhone = (phone) => {
  if (!phone || !String(phone).trim()) return true;
  return PHONE_REGEX.test(String(phone).trim());
};

export const extractApiError = (err, fallback = 'Something went wrong. Please try again.') => {
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (err?.message === 'Network Error') {
    return 'Unable to connect to the server. Please try again later.';
  }
  return err?.message || fallback;
};

export const extractFieldErrors = (err) => {
  const list = err?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, item) => {
    if (item?.field && item?.message) {
      acc[item.field] = item.message;
    }
    return acc;
  }, {});
};
