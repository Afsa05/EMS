const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const errorHandler = require('./middleware/errorHandler');
const { sendSuccess, sendError } = require('./utils/apiResponse');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const roleRoutes = require('./routes/roleRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const reportRoutes = require('./routes/reportRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const profileRoutes = require('./routes/profileRoutes');
const leaveRoutes = require('./routes/leaveRoutes');

const app = express();

const configuredOrigins = typeof env.clientUrl === 'string'
  ? env.clientUrl.split(',').map((origin) => origin.trim()).filter(Boolean)
  : [];
const allowedOrigins = new Set(
  [...configuredOrigins, env.nodeEnv !== 'production' ? 'http://127.0.0.1:5173' : null].filter(Boolean)
);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'TeamHub API is running',
    data: { status: 'ok' },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/leaves', leaveRoutes);

app.use((_req, res) => {
  return sendError(res, {
    statusCode: 404,
    message: 'API route not found',
  });
});

app.use(errorHandler);

module.exports = app;
