// Test script to create a notification
const mongoose = require('mongoose');
const { createNotification } = require('./routes/NotificationRoute');
const Notification = require('./models/NotificationModel');

// Connect to MongoDB
require('./connectdb.js');

const createTestNotifications = async () => {
  console.log('Connected to MongoDB');

  try {
    // Get a user ID from the database
    const User = require('./models/UserModel');
    const users = await User.find({}).limit(5);

    if (users.length === 0) {
      console.error('No users found in the database');
      return;
    }

    console.log('Found users:', users.map(u => ({ id: u._id, email: u.email, role: u.role })));

    // Clear existing test notifications
    console.log('Clearing existing test notifications...');
    await Notification.deleteMany({ title: { $regex: /^Test Notification/ } });

    // Create a test notification for each user
    for (const user of users) {
      // Create different types of notifications
      const notificationTypes = ['INFO', 'SUCCESS', 'WARNING', 'ERROR'];

      for (const type of notificationTypes) {
        const notification = await createNotification({
          userId: user._id,
          title: `Test Notification (${type})`,
          message: `This is a test ${type.toLowerCase()} notification for ${user.email}`,
          type,
          relatedTo: 'SYSTEM',
          link: '/notifications'
        });

        console.log(`Created ${type} notification for ${user.email}:`, notification?._id || 'Failed to create');
      }
    }

    // Count notifications per user
    for (const user of users) {
      const count = await Notification.countDocuments({ userId: user._id });
      const unreadCount = await Notification.countDocuments({ userId: user._id, read: false });
      console.log(`User ${user.email} has ${count} notifications (${unreadCount} unread)`);
    }

    console.log('Test notifications created successfully');
  } catch (error) {
    console.error('Error creating test notifications:', error);
    console.error('Error stack:', error.stack);
  }
};

createTestNotifications()
  .then(() => {
    console.log('Test completed');
    // Keep the connection open for a moment to ensure all operations complete
    setTimeout(() => {
      mongoose.disconnect();
      console.log('Disconnected from MongoDB');
      process.exit(0);
    }, 1000);
  })
  .catch(err => {
    console.error('Error in test script:', err);
    process.exit(1);
  });
