const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

// Resolve path to .env file relative to the scripts folder
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const User = require('../models/User');

const seedAdmin = async () => {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || 'Default Admin';

  if (!adminEmail || !adminPassword) {
    console.error('Error: Seeding failed. ADMIN_EMAIL and ADMIN_PASSWORD must be defined in your environment variables (.env file).');
    process.exit(1);
  }

  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/freelance_marketplace');
    console.log('MongoDB connection established.');

    console.log(`Checking if admin account ${adminEmail} already exists...`);
    const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });

    if (existingAdmin) {
      console.log('Admin account already exists in database.');
      process.exit(0);
    }

    console.log('Seeding admin account...');
    const admin = new User({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin'
    });

    await admin.save();
    console.log('--- Admin Account Seeded Successfully ---');
    console.log(`Name: ${adminName}`);
    console.log(`Email: ${adminEmail}`);
    console.log('-----------------------------------------');
    
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exit(1);
  }
};

seedAdmin();
