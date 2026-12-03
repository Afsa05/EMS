const Settings = require('../models/Settings');
const AppError = require('../utils/appError');
const { sendSuccess } = require('../utils/apiResponse');
const asyncHandler = require('../middleware/asyncHandler');

const getOrCreateSettings = async () => {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({ appName: 'TeamHub', defaultTheme: 'light' });
  }
  return settings;
};

const getSettings = asyncHandler(async (_req, res) => {
  const settings = await getOrCreateSettings();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Settings retrieved successfully',
    data: { settings },
  });
});

const updateSettings = asyncHandler(async (req, res) => {
  const { appName, defaultTheme } = req.body;
  const fieldErrors = [];

  if (!appName || !String(appName).trim()) {
    fieldErrors.push({ field: 'appName', message: 'Application name is required' });
  } else if (String(appName).trim().length < 2) {
    fieldErrors.push({ field: 'appName', message: 'Application name must be at least 2 characters' });
  }

  if (defaultTheme !== undefined && !['light', 'dark'].includes(defaultTheme)) {
    fieldErrors.push({ field: 'defaultTheme', message: 'Default theme must be light or dark' });
  }

  if (fieldErrors.length > 0) {
    throw new AppError(fieldErrors[0].message, 400, fieldErrors);
  }

  const settings = await getOrCreateSettings();
  settings.appName = String(appName).trim();
  if (defaultTheme) {
    settings.defaultTheme = defaultTheme;
  }
  await settings.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Settings updated successfully',
    data: { settings },
  });
});

module.exports = { getSettings, updateSettings };
