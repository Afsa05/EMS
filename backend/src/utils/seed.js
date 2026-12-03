const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Role = require('../models/Role');
const User = require('../models/User');
const Settings = require('../models/Settings');
const { DEFAULT_ROLES } = require('./constants');

const DEMO_PASSWORD = 'Password@123';

const seedDatabase = async () => {
  const roleMap = new Map();

  for (const roleDef of DEFAULT_ROLES) {
    let role = await Role.findOne({ name: roleDef.name });
    if (!role) {
      role = await Role.create(roleDef);
    }
    roleMap.set(roleDef.name, role);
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
