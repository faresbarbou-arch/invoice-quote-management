const express = require('express');
const router = express.Router();
const Notification = require('../models/NotificationModel');
const jwt = require('jsonwebtoken');

// Clé secrète pour JWT (devrait être dans les variables d'environnement en production)
const JWT_SECRET = process.env.JWT_SECRET || 'votre-cle-secrete-pour-jwt';

// Middleware to verify JWT token and extract userId
const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token non fourni' });
    }

    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(401).json({ error: 'Token invalide' });
      }

      req.userId = decoded.userId;
      req.userRole = decoded.role;
      next();
    });
  } catch (error) {
    console.error('Erreur lors de la vérification du token:', error.message);
    res.status(500).json({ error: 'Erreur serveur lors de la vérification du token' });
  }
};

// Create a new notification
router.post('/', verifyToken, async (req, res) => {
  try {
    console.log('Creating notification:', req.body);

    // If admin is creating a notification for another user
    const targetUserId = req.body.userId || req.userId;

    const notification = new Notification({
      ...req.body,
      userId: targetUserId,
      createdAt: new Date()
    });

    await notification.save();
    console.log('Notification created:', notification);

    res.status(201).json(notification);
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({
      message: 'Erreur lors de la création de la notification',
      error: error.message
    });
  }
});

// Get all notifications for the current user
router.get('/', verifyToken, async (req, res) => {
  try {
    console.log('Fetching notifications for user:', req.userId);
    console.log('User role:', req.userRole);
    console.log('Query params:', req.query);

    if (!req.userId) {
      console.error('No userId in request');
      return res.status(400).json({ message: 'User ID is required' });
    }

    // If admin wants to see all notifications
    let query = { userId: req.userId };
    if (req.userRole === 'ADMIN' && req.query.all === 'true') {
      query = {};
    }

    console.log('Using query:', query);

    // Ensure we're getting the most recent notifications first
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(req.query.limit) || 100); // Increased limit to ensure we get all notifications

    console.log(`Found ${notifications.length} notifications for user ${req.userId}`);

    // Log all notifications for debugging
    if (notifications.length > 0) {
      console.log('All notifications:', notifications.map(n => ({
        id: n._id,
        title: n.title,
        message: n.message,
        read: n.read,
        createdAt: n.createdAt,
        userId: n.userId
      })));
    } else {
      console.log('No notifications found for user');
    }

    // Add cache control headers to prevent caching
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      message: 'Erreur lors de la récupération des notifications',
      error: error.message
    });
  }
});

// Get unread notifications count
router.get('/unread', verifyToken, async (req, res) => {
  try {
    console.log('Counting unread notifications for user:', req.userId);

    if (!req.userId) {
      console.error('No userId in request for unread count');
      return res.status(400).json({ message: 'User ID is required' });
    }

    const count = await Notification.countDocuments({
      userId: req.userId,
      read: false
    });

    console.log('Unread count result:', count);

    // Add cache control headers to prevent caching
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    res.json({ count });
  } catch (error) {
    console.error('Error counting unread notifications:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      message: 'Erreur lors du comptage des notifications non lues',
      error: error.message
    });
  }
});

// Mark a notification as read
router.patch('/:id/read', verifyToken, async (req, res) => {
  try {
    console.log('Marking notification as read:', req.params.id, 'for user:', req.userId);

    // Validate the notification ID
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      console.error('Invalid notification ID format:', req.params.id);
      return res.status(400).json({ message: 'Format d\'ID de notification invalide' });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { read: true },
      { new: true }
    );

    if (!notification) {
      console.log('Notification not found:', req.params.id);
      return res.status(404).json({ message: 'Notification non trouvée' });
    }

    console.log('Notification marked as read:', notification._id);

    // Add cache control headers
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    res.json(notification);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      message: 'Erreur lors du marquage de la notification comme lue',
      error: error.message
    });
  }
});

// Mark all notifications as read
router.patch('/read-all', verifyToken, async (req, res) => {
  try {
    console.log('Marking all notifications as read for user:', req.userId);

    if (!req.userId) {
      console.error('No userId in request for marking all as read');
      return res.status(400).json({ message: 'User ID is required' });
    }

    const result = await Notification.updateMany(
      { userId: req.userId, read: false },
      { read: true }
    );

    console.log('Marked notifications as read:', result.modifiedCount);

    // Add cache control headers
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    res.json({
      message: 'Toutes les notifications ont été marquées comme lues',
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      message: 'Erreur lors du marquage de toutes les notifications comme lues',
      error: error.message
    });
  }
});

// Delete a notification
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    console.log('Deleting notification:', req.params.id, 'for user:', req.userId, 'with role:', req.userRole);

    // Validate the notification ID
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      console.error('Invalid notification ID format:', req.params.id);
      return res.status(400).json({ message: 'Format d\'ID de notification invalide' });
    }

    // Allow admins to delete any notification, but regular users can only delete their own
    const query = req.userRole === 'ADMIN'
      ? { _id: req.params.id }
      : { _id: req.params.id, userId: req.userId };

    console.log('Using delete query:', query);
    const notification = await Notification.findOneAndDelete(query);

    if (!notification) {
      console.log('Notification not found for deletion:', req.params.id);
      return res.status(404).json({ message: 'Notification non trouvée' });
    }

    console.log('Notification deleted successfully:', notification._id);

    // Add cache control headers
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    res.status(200).json({
      message: 'Notification supprimée avec succès',
      id: notification._id
    });
  } catch (error) {
    console.error('Error deleting notification:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      message: 'Erreur lors de la suppression de la notification',
      error: error.message
    });
  }
});

// Helper function to create notifications (for use in other routes)
const createNotification = async (data) => {
  try {
    console.log('Creating notification with data:', data);

    if (!data.userId) {
      console.error('Missing userId in notification data');
      return null;
    }

    const notification = new Notification({
      ...data,
      read: false, // Ensure it's marked as unread
      createdAt: new Date()
    });

    console.log('Saving notification:', notification);
    await notification.save();
    console.log('Notification saved successfully with ID:', notification._id);

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    console.error('Error stack:', error.stack);
    return null;
  }
};

module.exports = {
  router,
  createNotification
};
