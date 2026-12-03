const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Role = require('../models/Role');
const User = require('../models/User');
const Settings = require('../models/Settings');
const Leave = require('../models/Leave');
const { DEFAULT_ROLES, MODULES, buildPermission } = require('./constants');

const DEMO_PASSWORD = 'Password@123';

const addDaysUTC = (baseDate, days) =>
  new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), baseDate.getUTCDate() + days));

const seedDatabase = async () => {
  const roleMap = new Map();

  for (const roleDef of DEFAULT_ROLES) {
    let role = await Role.findOne({ name: roleDef.name });
    if (!role) {
      role = await Role.create(roleDef);
    } else {
      // Ensure existing default roles get any newly added modules (e.g. leaves)
      const existingModules = new Set(role.permissions.map((p) => p.module));
      let modified = false;
      for (const permDef of roleDef.permissions) {
        if (!existingModules.has(permDef.module)) {
          role.permissions.push(permDef);
          modified = true;
        }
      }
      if (modified) {
        await role.save();
      }
    }
    roleMap.set(roleDef.name, role);
  }

  // Ensure any custom roles also include all known modules
  const customRoles = await Role.find({ isDefault: false });
  for (const customRole of customRoles) {
    const existingModules = new Set(customRole.permissions.map((p) => p.module));
    let modified = false;
    for (const mod of MODULES) {
      if (!existingModules.has(mod)) {
        customRole.permissions.push(buildPermission(mod, {}));
        modified = true;
      }
    }
    if (modified) {
      await customRole.save();
    }
  }

  const existingSettings = await Settings.findOne();
  if (!existingSettings) {
    await Settings.create({ appName: 'TeamHub', defaultTheme: 'light' });
  }

  const userCount = await User.countDocuments();
  if (userCount === 0) {
    const sampleUsers = [
      {
        name: 'Alice Johnson',
        email: 'admin@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Admin')._id,
        department: 'HR',
        phone: '+1 555-0101',
        isActive: true,
      },
      {
        name: 'John Carter',
        email: 'manager@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Manager')._id,
        department: 'Engineering',
        phone: '+1 555-0102',
        isActive: true,
      },
      {
        name: 'Emma Davis',
        email: 'employee@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Employee')._id,
        department: 'Engineering',
        phone: '+1 555-0103',
        isActive: true,
      },
      {
        name: 'Liam Wilson',
        email: 'liam.wilson@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Manager')._id,
        department: 'Sales',
        phone: '+1 555-0104',
        isActive: true,
      },
      {
        name: 'Sophia Martinez',
        email: 'sophia.martinez@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Manager')._id,
        department: 'Finance',
        phone: '+1 555-0105',
        isActive: true,
      },
      {
        name: 'Noah Brown',
        email: 'noah.brown@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Employee')._id,
        department: 'Support',
        phone: '+1 555-0106',
        isActive: true,
      },
      {
        name: 'Olivia Taylor',
        email: 'olivia.taylor@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Employee')._id,
        department: 'HR',
        phone: '+1 555-0107',
        isActive: true,
      },
      {
        name: 'Mason Anderson',
        email: 'mason.anderson@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Employee')._id,
        department: 'Engineering',
        phone: '+1 555-0108',
        isActive: true,
      },
      {
        name: 'Ava Thomas',
        email: 'ava.thomas@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Employee')._id,
        department: 'Sales',
        phone: '+1 555-0109',
        isActive: true,
      },
      {
        name: 'Ethan Jackson',
        email: 'ethan.jackson@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Employee')._id,
        department: 'Finance',
        phone: '+1 555-0110',
        isActive: false,
      },
      {
        name: 'Isabella White',
        email: 'isabella.white@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Employee')._id,
        department: 'Support',
        phone: '+1 555-0111',
        isActive: true,
      },
      {
        name: 'Lucas Harris',
        email: 'lucas.harris@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Employee')._id,
        department: 'Engineering',
        phone: '+1 555-0112',
        isActive: true,
      },
      {
        name: 'Mia Clark',
        email: 'mia.clark@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Manager')._id,
        department: 'Support',
        phone: '+1 555-0113',
        isActive: true,
      },
      {
        name: 'Benjamin Lewis',
        email: 'benjamin.lewis@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Employee')._id,
        department: 'Sales',
        phone: '+1 555-0114',
        isActive: false,
      },
      {
        name: 'Charlotte Walker',
        email: 'charlotte.walker@teamhub.com',
        password: DEMO_PASSWORD,
        role: roleMap.get('Employee')._id,
        department: 'Operations',
        phone: '+1 555-0115',
        isActive: true,
      },
    ];

    for (const userData of sampleUsers) {
      await User.create(userData);
    }
  }

  const leaveCount = await Leave.countDocuments();
  if (leaveCount === 0) {
    const [adminUser, managerUser, employeeUser, noahUser, oliviaUser] = await Promise.all([
      User.findOne({ email: 'admin@teamhub.com' }),
      User.findOne({ email: 'manager@teamhub.com' }),
      User.findOne({ email: 'employee@teamhub.com' }),
      User.findOne({ email: 'noah.brown@teamhub.com' }),
      User.findOne({ email: 'olivia.taylor@teamhub.com' }),
    ]);

    const now = new Date();
    const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

    const sampleLeaves = [];
    if (employeeUser) {
      sampleLeaves.push(
        {
          employee: employeeUser._id,
          leaveType: 'Casual',
          startDate: addDaysUTC(today, 3),
          endDate: addDaysUTC(today, 4),
          totalDays: 2,
          reason: 'Attending a family wedding out of town.',
          status: 'Pending',
        },
        {
          employee: employeeUser._id,
          leaveType: 'Paid',
          startDate: addDaysUTC(today, 14),
          endDate: addDaysUTC(today, 16),
          totalDays: 3,
          reason: 'Planned annual vacation trip with family.',
          status: 'Approved',
          reviewedBy: managerUser?._id || adminUser?._id || null,
          reviewedAt: now,
          reviewComment: 'Approved. Have a great trip!',
        },
        {
          employee: employeeUser._id,
          leaveType: 'Sick',
          startDate: addDaysUTC(today, -10),
          endDate: addDaysUTC(today, -9),
          totalDays: 2,
          reason: 'Dental surgery recovery and follow-up.',
          status: 'Rejected',
          reviewedBy: managerUser?._id || adminUser?._id || null,
          reviewedAt: addDaysUTC(today, -11),
          reviewComment: 'Sprint release day conflict; please reschedule non-urgent visit.',
        }
      );
    }

    if (noahUser) {
      sampleLeaves.push({
        employee: noahUser._id,
        leaveType: 'Sick',
        startDate: addDaysUTC(today, 1),
        endDate: addDaysUTC(today, 2),
        totalDays: 2,
        reason: 'Experiencing seasonal flu and fever.',
        status: 'Pending',
      });
    }

    if (oliviaUser) {
      sampleLeaves.push({
        employee: oliviaUser._id,
        leaveType: 'Unpaid',
        startDate: addDaysUTC(today, 7),
        endDate: addDaysUTC(today, 9),
        totalDays: 3,
        reason: 'Personal home relocation and moving logistics.',
        status: 'Pending',
      });
    }

    if (managerUser) {
      sampleLeaves.push({
        employee: managerUser._id,
        leaveType: 'Paid',
        startDate: addDaysUTC(today, 10),
        endDate: addDaysUTC(today, 11),
        totalDays: 2,
        reason: 'Long weekend personal travel.',
        status: 'Pending',
      });
    }

    if (sampleLeaves.length > 0) {
      await Leave.insertMany(sampleLeaves);
    }
  }

  return roleMap;
};

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase();
      console.log('Database seeded successfully.');
      await mongoose.disconnect();
      process.exit(0);
    } catch (err) {
      console.error('Failed to seed database:', err);
      process.exit(1);
    }
  })();
}

module.exports = seedDatabase;
