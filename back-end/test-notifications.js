/**
 * Test script to generate notifications for all users
 * Run with: node test-notifications.js
 */

const mongoose = require('mongoose');
const User = require('./models/UserModel');
const { createNotification } = require('./routes/NotificationRoute');

// MongoDB connection string
const MONGODB_URI = "mongodb+srv://Gestion:Wajdi2025@cluster0.di6y2.mongodb.net/";

// Connect to MongoDB
mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// Function to create test notifications
async function createTestNotifications() {
  try {
    // Get all users
    const users = await User.find({});
    console.log(`Found ${users.length} users`);

    // Create a test notification for each user
    for (const user of users) {
      console.log(`Creating notifications for user: ${user.email} (${user._id})`);

      // Create different types of notifications
      const notificationTypes = ['INFO', 'SUCCESS', 'WARNING', 'ERROR'];
      const relatedToTypes = ['DEVIS', 'FACTURE', 'PAIEMENT', 'CLIENT', 'SYSTEM'];

      for (const type of notificationTypes) {
        const relatedTo = relatedToTypes[Math.floor(Math.random() * relatedToTypes.length)];

        const notification = await createNotification({
          userId: user._id,
          title: `Test Notification (${type})`,
          message: `This is a test ${type.toLowerCase()} notification for ${user.email} related to ${relatedTo.toLowerCase()}`,
          type,
          relatedTo,
          link: user.role === 'ADMIN'
            ? '/admin/notifications'
            : user.role === 'VENDEUR'
              ? '/vendeur/notifications'
              : '/entreprise/notifications'
        });

        console.log(`Created ${type} notification for ${user.email}:`, notification?._id || 'Failed to create');
      }
    }

    console.log('Test notifications created successfully');
  } catch (error) {
    console.error('Error creating test notifications:', error);
  } finally {
    // Close MongoDB connection
    mongoose.connection.close();
    console.log('MongoDB connection closed');
  }
}

// Run the function
createTestNotifications();
