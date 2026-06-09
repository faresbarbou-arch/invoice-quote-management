import React from 'react';
import {
  ListItem,
  ListItemText,
  ListItemAvatar,
  Typography,
  Box,
  IconButton,
  styled,
  alpha
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Info as InfoIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  AccessTime as AccessTimeIcon,
  MarkEmailRead as MarkEmailReadIcon,
  Delete as DeleteIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../contexts/NotificationContext';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

const StyledListItem = styled(ListItem)(({ theme, read }) => ({
  padding: theme.spacing(1.5, 2),
  transition: 'background-color 0.2s ease',
  '&:hover': {
    backgroundColor: theme.palette.mode === "dark"
      ? alpha(theme.palette.background.default, 0.6)
      : alpha(theme.palette.action.hover, 0.1),
  },
  borderLeft: read
    ? 'none'
    : `3px solid ${theme.palette.primary.main}`,
  backgroundColor: read
    ? 'transparent'
    : alpha(theme.palette.action.hover, 0.1),
  borderBottom: `1px solid ${theme.palette.mode === "dark"
    ? "rgba(255, 255, 255, 0.05)"
    : "rgba(0, 0, 0, 0.05)"}`,
}));

const NotificationItem = ({ notification, onClose }) => {
  const navigate = useNavigate();
  const { markAsRead, deleteNotification } = useNotifications();

  // Log notification details for debugging
  React.useEffect(() => {
    console.log('Rendering notification:', {
      id: notification._id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      read: notification.read,
      createdAt: notification.createdAt
    });
  }, [notification]);

  const getIcon = () => {
    switch (notification.type) {
      case 'SUCCESS':
        return <CheckCircleIcon color="success" />;
      case 'WARNING':
        return <WarningIcon color="warning" />;
      case 'ERROR':
        return <ErrorIcon color="error" />;
      case 'INFO':
      default:
        return <InfoIcon color="info" />;
    }
  };

  const handleClick = () => {
    console.log(`Notification clicked: ${notification._id}, has link: ${!!notification.link}`);

    if (!notification.read) {
      console.log(`Auto-marking notification ${notification._id} as read on click`);
      markAsRead(notification._id);
    }

    if (notification.link) {
      console.log(`Navigating to: ${notification.link}`);
      navigate(notification.link);

      if (onClose) {
        console.log('Closing notification menu');
        onClose();
      }
    }
  };

  const handleMarkAsRead = (e) => {
    e.stopPropagation();
    console.log(`Marking notification ${notification._id} as read from UI`);
    if (!notification.read) {
      markAsRead(notification._id);
    } else {
      console.log('Notification already marked as read');
    }
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    console.log(`Deleting notification ${notification._id} from UI`);
    deleteNotification(notification._id);
  };

  const formatDate = (dateString) => {
    try {
      if (!dateString) return 'Date inconnue';

      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        console.error('Invalid date:', dateString);
        return 'Date invalide';
      }

      return formatDistanceToNow(date, { addSuffix: true, locale: fr });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Date inconnue';
    }
  };

  return (
    <StyledListItem
      alignItems="flex-start"
      read={notification.read ? 1 : 0}
      onClick={handleClick}
      sx={{ cursor: notification.link ? 'pointer' : 'default' }}
    >
      <ListItemAvatar sx={{ minWidth: 40, mt: 0.5 }}>
        {getIcon()}
      </ListItemAvatar>
      <ListItemText
        primary={
          <Typography variant="subtitle2" sx={{ fontWeight: notification.read ? 400 : 600, mb: 0.5 }}>
            {notification.title}
          </Typography>
        }
        secondary={
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
              {notification.message}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{
              display: 'flex',
              alignItems: 'center',
              fontWeight: 500,
              fontSize: '0.7rem'
            }}>
              <AccessTimeIcon sx={{ fontSize: 12, mr: 0.5 }} />
              {formatDate(notification.createdAt)}
            </Typography>
          </>
        }
      />
      <Box sx={{ display: 'flex', flexDirection: 'column', ml: 1 }}>
        {!notification.read && (
          <IconButton
            size="small"
            onClick={handleMarkAsRead}
            sx={{ mb: 0.5 }}
            title="Marquer comme lu"
          >
            <MarkEmailReadIcon fontSize="small" />
          </IconButton>
        )}
        <IconButton
          size="small"
          onClick={handleDelete}
          title="Supprimer"
        >
          <DeleteIcon fontSize="small" />
        </IconButton>
      </Box>
    </StyledListItem>
  );
};

export default NotificationItem;
