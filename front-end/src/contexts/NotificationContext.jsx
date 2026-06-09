import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';

const NotificationContext = createContext();

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  const { token, isAuthenticated, currentUser } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Make sure we have a consistent API URL
  const API_URL = "http://localhost:5000/api";

  // Function to fetch notifications
  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated || !token) {
      console.log('Not authenticated or no token, skipping notification fetch');
      return;
    }

    console.log('Fetching notifications for user:', currentUser?._id);
    setLoading(true);
    setError(null);

    try {
      // Ensure we're using the correct URL format
      const notificationsUrl = `${API_URL}/notifications`;
      console.log('Making API request to:', notificationsUrl);
      console.log('Using token:', token.substring(0, 10) + '...');

      // Add a timestamp parameter to prevent caching
      const response = await axios.get(`${notificationsUrl}?timestamp=${new Date().getTime()}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      console.log('Notifications API response status:', response.status);
      console.log('Notifications received:', response.data);

      if (Array.isArray(response.data)) {
        // Sort notifications by createdAt date (newest first)
        const sortedNotifications = [...response.data].sort((a, b) =>
          new Date(b.createdAt) - new Date(a.createdAt)
        );

        console.log(`Processed ${sortedNotifications.length} notifications`);
        setNotifications(sortedNotifications);

        const unreadNotifications = sortedNotifications.filter(n => !n.read);
        setUnreadCount(unreadNotifications.length);
        console.log('Unread count:', unreadNotifications.length);

        if (unreadNotifications.length > 0) {
          console.log('Unread notifications:', unreadNotifications.map(n => ({
            id: n._id,
            title: n.title,
            read: n.read
          })));
        }

        // Log all notifications for debugging
        console.log('All notifications:', sortedNotifications.map(n => ({
          id: n._id,
          title: n.title,
          message: n.message.substring(0, 30) + (n.message.length > 30 ? '...' : ''),
          read: n.read,
          createdAt: new Date(n.createdAt).toLocaleString()
        })));
      } else {
        console.error('Unexpected response format:', response.data);
        setNotifications([]);
        setUnreadCount(0);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);

      if (err.response) {
        console.error('Error status:', err.response.status);
        console.error('Error data:', err.response.data);
      } else if (err.request) {
        console.error('No response received:', err.request);
      } else {
        console.error('Error message:', err.message);
      }

      setError('Erreur lors de la récupération des notifications');
      // Don't clear existing notifications on error to prevent flickering
      // Only set unreadCount to 0 if we don't have any notifications
      if (notifications.length === 0) {
        setUnreadCount(0);
      }
    } finally {
      setLoading(false);
    }
  }, [API_URL, token, isAuthenticated, currentUser?._id, notifications.length]);

  // Function to fetch unread count
  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated || !token) {
      console.log('Not authenticated or no token, skipping unread count fetch');
      return;
    }

    try {
      // Ensure we're using the correct URL format
      const unreadUrl = `${API_URL}/notifications/unread`;
      console.log('Fetching unread count from:', unreadUrl);

      const response = await axios.get(unreadUrl, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        // Add cache control parameters
        params: {
          timestamp: new Date().getTime() // Add timestamp to prevent caching
        }
      });

      console.log('Unread count API response status:', response.status);
      console.log('Unread count received:', response.data);

      if (response.data && typeof response.data.count === 'number') {
        console.log(`Setting unread count to ${response.data.count}`);
        setUnreadCount(response.data.count);
      } else {
        console.error('Invalid unread count format:', response.data);
        // Fallback to counting unread notifications from the notifications array
        const unreadCount = notifications.filter(n => !n.read).length;
        console.log(`Fallback: Setting unread count to ${unreadCount} based on local notifications`);
        setUnreadCount(unreadCount);
      }
    } catch (err) {
      console.error('Error fetching unread count:', err);

      if (err.response) {
        console.error('Error status:', err.response.status);
        console.error('Error data:', err.response.data);
      } else if (err.request) {
        console.error('No response received:', err.request);
      } else {
        console.error('Error message:', err.message);
      }

      // Fallback to counting unread notifications from the notifications array
      const unreadCount = notifications.filter(n => !n.read).length;
      console.log(`Error fallback: Setting unread count to ${unreadCount} based on local notifications`);
      setUnreadCount(unreadCount);
    }
  }, [API_URL, token, isAuthenticated, notifications]);

  // Function to mark a notification as read
  const markAsRead = useCallback(async (notificationId) => {
    if (!isAuthenticated || !token) {
      console.log('Not authenticated or no token, cannot mark notification as read');
      return;
    }

    try {
      console.log(`Marking notification ${notificationId} as read`);
      const readUrl = `${API_URL}/notifications/${notificationId}/read`;

      const response = await axios.patch(readUrl, {}, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      console.log(`Mark as read response status:`, response.status);

      // Update local state
      setNotifications(prev => {
        const updated = prev.map(notification =>
          notification._id === notificationId
            ? { ...notification, read: true }
            : notification
        );
        console.log(`Updated notification ${notificationId} to read=true in local state`);
        return updated;
      });

      setUnreadCount(prev => {
        const newCount = Math.max(0, prev - 1);
        console.log(`Decreased unread count from ${prev} to ${newCount}`);
        return newCount;
      });
    } catch (err) {
      console.error('Error marking notification as read:', err);

      if (err.response) {
        console.error('Error status:', err.response.status);
        console.error('Error data:', err.response.data);
      } else if (err.request) {
        console.error('No response received:', err.request);
      } else {
        console.error('Error message:', err.message);
      }

      // Still update the UI optimistically to improve user experience
      console.log('Optimistically updating UI despite error');
      setNotifications(prev =>
        prev.map(notification =>
          notification._id === notificationId
            ? { ...notification, read: true }
            : notification
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
  }, [API_URL, token, isAuthenticated]);

  // Function to mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    if (!isAuthenticated || !token) {
      console.log('Not authenticated or no token, cannot mark all notifications as read');
      return;
    }

    try {
      console.log('Marking all notifications as read');
      const readAllUrl = `${API_URL}/notifications/read-all`;

      const response = await axios.patch(readAllUrl, {}, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      console.log('Mark all as read response status:', response.status);
      console.log('Mark all as read response data:', response.data);

      // Update local state
      setNotifications(prev => {
        const updated = prev.map(notification => ({ ...notification, read: true }));
        console.log(`Marked all ${updated.length} notifications as read in local state`);
        return updated;
      });

      console.log('Setting unread count to 0');
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all notifications as read:', err);

      if (err.response) {
        console.error('Error status:', err.response.status);
        console.error('Error data:', err.response.data);
      } else if (err.request) {
        console.error('No response received:', err.request);
      } else {
        console.error('Error message:', err.message);
      }

      // Still update the UI optimistically to improve user experience
      console.log('Optimistically updating UI despite error');
      setNotifications(prev =>
        prev.map(notification => ({ ...notification, read: true }))
      );
      setUnreadCount(0);
    }
  }, [API_URL, token, isAuthenticated]);

  // Function to delete a notification
  const deleteNotification = useCallback(async (notificationId) => {
    if (!isAuthenticated || !token) {
      console.log('Not authenticated or no token, cannot delete notification');
      return;
    }

    try {
      console.log(`Deleting notification ${notificationId}`);
      const deleteUrl = `${API_URL}/notifications/${notificationId}`;

      const response = await axios.delete(deleteUrl, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      console.log('Delete notification response status:', response.status);

      // Update local state
      const deletedNotification = notifications.find(n => n._id === notificationId);
      console.log('Deleted notification:', deletedNotification);

      setNotifications(prev => {
        const filtered = prev.filter(n => n._id !== notificationId);
        console.log(`Removed notification ${notificationId} from local state, ${filtered.length} notifications remaining`);
        return filtered;
      });

      if (deletedNotification && !deletedNotification.read) {
        setUnreadCount(prev => {
          const newCount = Math.max(0, prev - 1);
          console.log(`Decreased unread count from ${prev} to ${newCount} after deletion`);
          return newCount;
        });
      }
    } catch (err) {
      console.error('Error deleting notification:', err);

      if (err.response) {
        console.error('Error status:', err.response.status);
        console.error('Error data:', err.response.data);
      } else if (err.request) {
        console.error('No response received:', err.request);
      } else {
        console.error('Error message:', err.message);
      }

      // Still update the UI optimistically to improve user experience
      console.log('Optimistically updating UI despite error');
      const deletedNotification = notifications.find(n => n._id === notificationId);
      setNotifications(prev => prev.filter(n => n._id !== notificationId));

      if (deletedNotification && !deletedNotification.read) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    }
  }, [API_URL, token, isAuthenticated, notifications]);

  // Fetch notifications on mount and when auth state changes
  useEffect(() => {
    if (isAuthenticated && token && currentUser?._id) {
      console.log('Auth state changed, fetching notifications for user:', currentUser._id);
      // Add a small delay to ensure the auth state is fully updated
      const timer = setTimeout(() => {
        fetchNotifications();
      }, 500);
      return () => clearTimeout(timer);
    } else {
      console.log('Not authenticated or missing user ID, clearing notifications');
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [isAuthenticated, token, currentUser?._id, fetchNotifications]);

  // Set up polling for new notifications
  useEffect(() => {
    if (!isAuthenticated || !token || !currentUser?._id) {
      console.log('Not setting up polling - not authenticated or missing user ID');
      return;
    }

    console.log('Setting up polling for notifications for user:', currentUser._id);

    // Fetch both notifications and unread count immediately
    fetchNotifications();
    fetchUnreadCount();

    // Then set up interval for both full notifications and unread count
    const unreadInterval = setInterval(() => {
      console.log('Polling for unread count');
      fetchUnreadCount();
    }, 15000); // Check unread count every 15 seconds (reduced from 30s)

    const notificationsInterval = setInterval(() => {
      console.log('Polling for new notifications');
      fetchNotifications();
    }, 30000); // Refresh full notifications every 30 seconds (reduced from 60s)

    return () => {
      console.log('Clearing notification polling intervals');
      clearInterval(unreadInterval);
      clearInterval(notificationsInterval);
    };
  }, [isAuthenticated, token, currentUser?._id, fetchUnreadCount, fetchNotifications]);

  const value = {
    notifications,
    unreadCount,
    loading,
    error,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export default NotificationContext;
