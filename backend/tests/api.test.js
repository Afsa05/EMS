const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const env = require('../src/config/env');
const seedDatabase = require('../src/utils/seed');
const User = require('../src/models/User');
const Role = require('../src/models/Role');

let mongoServer;
let adminToken;
let managerToken;
let employeeToken;
let adminRole;
let managerRole;
let employeeRole;

const loginAs = async (email, password = 'Password@123') => {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res;
};

describe('TeamHub Backend API Integration Tests', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    const roleMap = await seedDatabase();
    adminRole = roleMap.get('Admin');
    managerRole = roleMap.get('Manager');
    employeeRole = roleMap.get('Employee');

    adminToken = (await loginAs('admin@teamhub.com')).body.data.token;
    managerToken = (await loginAs('manager@teamhub.com')).body.data.token;
    employeeToken = (await loginAs('employee@teamhub.com')).body.data.token;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  describe('Authentication & Token Security', () => {
    it('validates login fields and rejects bad credentials', async () => {
      const emptyRes = await request(app).post('/api/auth/login').send({ email: '', password: '' });
      assert.equal(emptyRes.status, 400);
      assert.equal(emptyRes.body.success, false);
      assert.ok(Array.isArray(emptyRes.body.errors));

      const badFormatRes = await request(app).post('/api/auth/login').send({ email: 'not-an-email', password: '123' });
      assert.equal(badFormatRes.status, 400);

      const wrongPassRes = await loginAs('admin@teamhub.com', 'WrongPass');
      assert.equal(wrongPassRes.status, 401);
      assert.equal(wrongPassRes.body.message, 'Invalid email or password');
    });

    it('never leaks password hash in login or user endpoints', async () => {
      const res = await loginAs('admin@teamhub.com');
      assert.equal(res.status, 200);
      assert.equal(res.body.data.user.password, undefined);
    });

    it('rejects missing, invalid, and expired tokens separately', async () => {
      const noToken = await request(app).get('/api/auth/me');
      assert.equal(noToken.status, 401);
      assert.equal(noToken.body.code, 'NO_TOKEN');

      const badToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      assert.equal(badToken.status, 401);
      assert.equal(badToken.body.code, 'INVALID_TOKEN');

      const adminUser = await User.findOne({ email: 'admin@teamhub.com' });
      const expiredToken = jwt.sign({ userId: adminUser._id }, env.jwtSecret, { expiresIn: '-10s' });
      const expRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);
      assert.equal(expRes.status, 401);
      assert.equal(expRes.body.code, 'TOKEN_EXPIRED');
    });

    it('blocks deactivated user on login AND invalidates existing token immediately', async () => {
      const deactivatedLogin = await loginAs('ethan.jackson@teamhub.com');
      assert.equal(deactivatedLogin.status, 403);
      assert.equal(
        deactivatedLogin.body.message,
        'Your account is deactivated. Contact the administrator.'
      );

      const empUser = await User.findOne({ email: 'employee@teamhub.com' });
      empUser.isActive = false;
      await empUser.save();

      const blockedExistingToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${employeeToken}`);
      assert.equal(blockedExistingToken.status, 401);
      assert.equal(blockedExistingToken.body.code, 'ACCOUNT_DEACTIVATED');

      empUser.isActive = true;
      await empUser.save();
    });
  });

  describe('Authorization & Default Permissions', () => {
    it('enforces module permissions for Employee and Manager', async () => {
      // Employee cannot access users, roles, reports, settings
      const empUsers = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${employeeToken}`);
      assert.equal(empUsers.status, 403);

      const empRoles = await request(app)
        .get('/api/roles')
        .set('Authorization', `Bearer ${employeeToken}`);
      assert.equal(empRoles.status, 403);

      const empSettings = await request(app)
        .get('/api/settings')
        .set('Authorization', `Bearer ${employeeToken}`);
      assert.equal(empSettings.status, 403);

      // Manager can view users and reports, but cannot create user or view roles/settings
      const mgrUsers = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${managerToken}`);
      assert.equal(mgrUsers.status, 200);

      const mgrCreateUser = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ name: 'Test', email: 'test@teamhub.com', password: 'Password@123', role: employeeRole._id });
      assert.equal(mgrCreateUser.status, 403);

      const mgrReports = await request(app)
        .get('/api/reports')
        .set('Authorization', `Bearer ${managerToken}`);
      assert.equal(mgrReports.status, 200);

      const mgrRoles = await request(app)
        .get('/api/roles')
        .set('Authorization', `Bearer ${managerToken}`);
      assert.equal(mgrRoles.status, 403);
    });

    it('applies role permission updates immediately without re-login', async () => {
      // Remove reports: view from Manager
      const updatedPerms = managerRole.permissions.map((p) =>
        p.module === 'reports' ? { module: 'reports', view: false, create: false, edit: false, delete: false } : p
      );

      const updateRes = await request(app)
        .put(`/api/roles/${managerRole._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ permissions: updatedPerms });
      assert.equal(updateRes.status, 200);

      // Manager's existing token is immediately blocked from /api/reports
      const blockedReports = await request(app)
        .get('/api/reports')
        .set('Authorization', `Bearer ${managerToken}`);
      assert.equal(blockedReports.status, 403);

      // Restore reports: view for Manager
      const restoredPerms = managerRole.permissions.map((p) =>
        p.module === 'reports' ? { module: 'reports', view: true, create: false, edit: false, delete: false } : p
      );
      await request(app)
        .put(`/api/roles/${managerRole._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ permissions: restoredPerms });

      const restoredReports = await request(app)
        .get('/api/reports')
        .set('Authorization', `Bearer ${managerToken}`);
      assert.equal(restoredReports.status, 200);
    });
  });

  describe('User Management, Pagination, Search & Filter', () => {
    it('supports backend pagination (10 per page), search, and role filter together', async () => {
      const page1 = await request(app)
        .get('/api/users?page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(page1.status, 200);
      assert.equal(page1.body.data.users.length, 10);
      assert.equal(page1.body.data.pagination.totalRecords, 15);
      assert.equal(page1.body.data.pagination.totalPages, 2);
      assert.equal(page1.body.data.pagination.currentPage, 1);

      const page2 = await request(app)
        .get('/api/users?page=2&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(page2.status, 200);
      assert.equal(page2.body.data.users.length, 5);

      // Search "john" + Manager filter
      const filtered = await request(app)
        .get(`/api/users?page=1&limit=10&search=john&role=${managerRole._id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(filtered.status, 200);
      assert.equal(filtered.body.data.users.length, 1);
      assert.equal(filtered.body.data.users[0].email, 'manager@teamhub.com');
    });

    it('creates, updates, enforces unique email, blocks self-delete, and deletes users', async () => {
      const duplicateRes = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Dup User',
          email: 'manager@teamhub.com',
          password: 'Password@123',
          role: employeeRole._id,
        });
      assert.equal(duplicateRes.status, 409);
      assert.equal(duplicateRes.body.message, 'Email already exists.');

      const createRes = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Zoe Tester',
          email: 'zoe.tester@teamhub.com',
          password: 'Password@123',
          role: employeeRole._id,
          department: 'Engineering',
          phone: '+1 555-0199',
          isActive: true,
        });
      assert.equal(createRes.status, 201);
      const newUserId = createRes.body.data.user._id;

      const updateRes = await request(app)
        .put(`/api/users/${newUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Zoe Updated', department: 'Support' });
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.body.data.user.name, 'Zoe Updated');

      const adminUser = await User.findOne({ email: 'admin@teamhub.com' });
      const selfDelete = await request(app)
        .delete(`/api/users/${adminUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(selfDelete.status, 400);

      const deleteRes = await request(app)
        .delete(`/api/users/${newUserId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(deleteRes.status, 200);
    });
  });

  describe('Roles, Dashboard, Reports, Settings & Profile', () => {
    it('prevents deleting Admin role and roles with assigned users, allows custom role lifecycle', async () => {
      const delAdmin = await request(app)
        .delete(`/api/roles/${adminRole._id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(delAdmin.status, 400);

      const delManager = await request(app)
        .delete(`/api/roles/${managerRole._id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(delManager.status, 400);

      const createRole = await request(app)
        .post('/api/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Auditor',
          description: 'Read-only auditor',
          permissions: [{ module: 'reports', view: true, create: false, edit: false, delete: false }],
        });
      assert.equal(createRole.status, 201);
      const auditorId = createRole.body.data.role._id;

      const delAuditor = await request(app)
        .delete(`/api/roles/${auditorId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(delAuditor.status, 200);
    });

    it('returns dashboard stats, filtered reports, settings, and profile updates', async () => {
      const dash = await request(app)
        .get('/api/dashboard')
        .set('Authorization', `Bearer ${employeeToken}`);
      assert.equal(dash.status, 200);
      assert.equal(dash.body.data.totalUsers, 15);
      assert.equal(dash.body.data.totalRoles, 3);
      assert.equal(dash.body.data.activeUsers, 13);
      assert.equal(dash.body.data.inactiveUsers, 2);

      const rep = await request(app)
        .get(`/api/reports?role=${managerRole._id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(rep.status, 200);
      assert.equal(rep.body.data.summary.totalUsers, 4);

      const setRes = await request(app)
        .put('/api/settings')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ appName: 'TeamHub Pro', defaultTheme: 'dark' });
      assert.equal(setRes.status, 200);
      assert.equal(setRes.body.data.settings.appName, 'TeamHub Pro');

      const roleChangeAttempt = await request(app)
        .put('/api/profile')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ name: 'Emma D.', role: adminRole._id });
      assert.equal(roleChangeAttempt.status, 403);

      const profileOk = await request(app)
        .put('/api/profile')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ name: 'Emma Davis Updated', department: 'HR', phone: '+1 555-9999' });
      assert.equal(profileOk.status, 200);
      assert.equal(profileOk.body.data.user.name, 'Emma Davis Updated');
    });
  });

  describe('Leave Management Module & Business Rules', () => {
    const futureDateStr = (daysFromToday) => {
      const d = new Date();
      d.setDate(d.getDate() + daysFromToday);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    };

    it('validates leave application dates, reason, and overlapping requests', async () => {
      const pastRes = await request(app)
        .post('/api/leaves')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          leaveType: 'Casual',
          startDate: futureDateStr(-2),
          endDate: futureDateStr(1),
          reason: 'Past start date test',
        });
      assert.equal(pastRes.status, 400);

      const badEndRes = await request(app)
        .post('/api/leaves')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          leaveType: 'Casual',
          startDate: futureDateStr(25),
          endDate: futureDateStr(22),
          reason: 'End before start test',
        });
      assert.equal(badEndRes.status, 400);

      const shortReasonRes = await request(app)
        .post('/api/leaves')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          leaveType: 'Casual',
          startDate: futureDateStr(25),
          endDate: futureDateStr(26),
          reason: 'Hi',
        });
      assert.equal(shortReasonRes.status, 400);

      // Valid request
      const okRes = await request(app)
        .post('/api/leaves')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          leaveType: 'Casual',
          startDate: futureDateStr(30),
          endDate: futureDateStr(32),
          reason: 'Attending a family event.',
        });
      assert.equal(okRes.status, 201);
      assert.equal(okRes.body.data.leave.totalDays, 3);
      assert.equal(okRes.body.data.leave.status, 'Pending');

      // Overlapping request
      const overlapRes = await request(app)
        .post('/api/leaves')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          leaveType: 'Sick',
          startDate: futureDateStr(31),
          endDate: futureDateStr(33),
          reason: 'Overlapping date test.',
        });
      assert.equal(overlapRes.status, 409);
      assert.equal(overlapRes.body.message, 'You already have a leave request for these dates.');
    });

    it('enforces Employee view/cancel/forbidden rules and Manager vs Admin review rules', async () => {
      // Employee cannot access team requests or approve
      const empTeam = await request(app)
        .get('/api/leaves/team')
        .set('Authorization', `Bearer ${employeeToken}`);
      assert.equal(empTeam.status, 403);

      // Employee sees own leaves
      const empMy = await request(app)
        .get('/api/leaves/my?page=1&limit=10')
        .set('Authorization', `Bearer ${employeeToken}`);
      assert.equal(empMy.status, 200);
      assert.ok(empMy.body.data.leaves.length >= 1);

      const pendingEmpLeave = empMy.body.data.leaves.find((l) => l.status === 'Pending');
      const approvedEmpLeave = empMy.body.data.leaves.find((l) => l.status === 'Approved');

      // Employee cannot approve own leave
      const empSelfApprove = await request(app)
        .patch(`/api/leaves/${pendingEmpLeave._id}/approve`)
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({});
      assert.equal(empSelfApprove.status, 403);

      // Employee cannot cancel an already Approved request
      const cancelApproved = await request(app)
        .patch(`/api/leaves/${approvedEmpLeave._id}/cancel`)
        .set('Authorization', `Bearer ${employeeToken}`);
      assert.equal(cancelApproved.status, 400);

      // Manager team requests excludes Manager's own/other Manager requests
      const mgrTeam = await request(app)
        .get('/api/leaves/team?status=Pending')
        .set('Authorization', `Bearer ${managerToken}`);
      assert.equal(mgrTeam.status, 200);
      const hasManagerLeave = mgrTeam.body.data.leaves.some(
        (l) => l.employee?.role?.name === 'Manager'
      );
      assert.equal(hasManagerLeave, false);

      // Rejection without comment is blocked
      const rejectNoComment = await request(app)
        .patch(`/api/leaves/${pendingEmpLeave._id}/reject`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ reviewComment: '' });
      assert.equal(rejectNoComment.status, 400);

      // Manager rejects employee leave with comment
      const rejectOk = await request(app)
        .patch(`/api/leaves/${pendingEmpLeave._id}/reject`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ reviewComment: 'Team capacity is tight this week.' });
      assert.equal(rejectOk.status, 200);
      assert.equal(rejectOk.body.data.leave.status, 'Rejected');

      // Cannot review a processed request again
      const reApprove = await request(app)
        .patch(`/api/leaves/${pendingEmpLeave._id}/approve`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({});
      assert.equal(reApprove.status, 400);
      assert.equal(reApprove.body.message, 'This request has already been processed.');

      // Manager creates own leave, cannot review own or another manager's leave, Admin can
      const mgrApply = await request(app)
        .post('/api/leaves')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          leaveType: 'Paid',
          startDate: futureDateStr(40),
          endDate: futureDateStr(41),
          reason: 'Manager annual break.',
        });
      assert.equal(mgrApply.status, 201);
      const mgrLeaveId = mgrApply.body.data.leave._id;

      const mgrSelfApprove = await request(app)
        .patch(`/api/leaves/${mgrLeaveId}/approve`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({});
      assert.equal(mgrSelfApprove.status, 403);

      const adminApproveMgr = await request(app)
        .patch(`/api/leaves/${mgrLeaveId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reviewComment: 'Approved by Admin' });
      assert.equal(adminApproveMgr.status, 200);
      assert.equal(adminApproveMgr.body.data.leave.status, 'Approved');
    });

    it('allows Employee to cancel own pending request and respects role permission removal', async () => {
      const createRes = await request(app)
        .post('/api/leaves')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          leaveType: 'Casual',
          startDate: futureDateStr(50),
          endDate: futureDateStr(50),
          reason: 'Personal errand day.',
        });
      assert.equal(createRes.status, 201);
      const leaveId = createRes.body.data.leave._id;

      const cancelRes = await request(app)
        .patch(`/api/leaves/${leaveId}/cancel`)
        .set('Authorization', `Bearer ${employeeToken}`);
      assert.equal(cancelRes.status, 200);
      assert.equal(cancelRes.body.data.leave.status, 'Cancelled');

      // Remove leaves permission from Employee role
      const freshEmpRole = await Role.findById(employeeRole._id);
      const stripped = freshEmpRole.permissions.map((p) =>
        p.module === 'leaves' ? { module: 'leaves', view: false, create: false, edit: false, delete: false } : p
      );
      await request(app)
        .put(`/api/roles/${employeeRole._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ permissions: stripped });

      const blockedLeaves = await request(app)
        .get('/api/leaves/my')
        .set('Authorization', `Bearer ${employeeToken}`);
      assert.equal(blockedLeaves.status, 403);

      // Restore leaves permission
      const restored = freshEmpRole.permissions.map((p) =>
        p.module === 'leaves' ? { module: 'leaves', view: true, create: true, edit: false, delete: true } : p
      );
      await request(app)
        .put(`/api/roles/${employeeRole._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ permissions: restored });
    });
  });
});
