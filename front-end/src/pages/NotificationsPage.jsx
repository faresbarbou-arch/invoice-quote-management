import React, { useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Divider,
  Button,
  CircularProgress,
  List,
  Alert
} from '@mui/material';
import { useNotifications } from '../contexts/NotificationContext';
import { useLanguage } from '../contexts/LanguageContext';
import { translate } from '../utils/translations';
import NotificationItem from '../components/NotificationItem';
import NotificationsOffIcon from '@mui/icons-material/NotificationsOff';
import MarkEmailReadIcon from '@mui/icons-material/MarkEmailRead';

const NotificationsPage = () => {
  const { notifications, unreadCount, loading, error, fetchNotifications, markAllAsRead } = useNotifications();
  const { language } = useLanguage();

  useEffect(() => {
    console.log('NotificationsPage mounted, fetching notifications');
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAllAsRead = () => {
    markAllAsRead();
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          {translate('notifications', language)}
        </Typography>
        {unreadCount > 0 && (
          <Button
            variant="outlined"
            startIcon={<MarkEmailReadIcon />}
            onClick={handleMarkAllAsRead}
          >
            {translate('mark_all_read', language)}
          </Button>
        )}
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ mb: 3 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : notifications.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <NotificationsOffIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              {translate('no_notifications', language)}
            </Typography>
          </Box>
        ) : (
          <>
            <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                {notifications.length} {translate('notifications', language)}
                {unreadCount > 0 && ` (${unreadCount} ${translate('unread', language)})`}
              </Typography>
            </Box>
            <Divider />
            <List sx={{ p: 0 }}>
              {notifications.map((notification) => (
                <NotificationItem
                  key={notification._id}
                  notification={notification}
                />
              ))}
            </List>
          </>
        )}
      </Paper>
    </Box>
  );
};

export default NotificationsPage;
