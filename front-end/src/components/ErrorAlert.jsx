import React from 'react';
import {
  Alert,
  AlertTitle,
  Snackbar,
  IconButton,
  Box,
  Typography,
  Collapse
} from '@mui/material';
import {
  Close as CloseIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  CheckCircle as SuccessIcon
} from '@mui/icons-material';

/**
 * Composant d'alerte réutilisable pour afficher les erreurs et messages
 * Peut être utilisé en mode inline ou en mode snackbar
 */
const ErrorAlert = ({
  error,
  severity = 'error',
  variant = 'inline', // 'inline' ou 'snackbar'
  title = null,
  onClose,
  autoHideDuration = 6000,
  showIcon = true,
  closable = true,
  sx = {},
  ...props
}) => {
  if (!error) return null;

  const getIcon = () => {
    switch (severity) {
      case 'error':
        return <ErrorIcon />;
      case 'warning':
        return <WarningIcon />;
      case 'info':
        return <InfoIcon />;
      case 'success':
        return <SuccessIcon />;
      default:
        return <ErrorIcon />;
    }
  };

  const getTitle = () => {
    if (title) return title;
    
    switch (severity) {
      case 'error':
        return 'Erreur';
      case 'warning':
        return 'Attention';
      case 'info':
        return 'Information';
      case 'success':
        return 'Succès';
      default:
        return 'Erreur';
    }
  };

  const alertContent = (
    <Alert
      severity={severity}
      icon={showIcon ? getIcon() : false}
      action={
        closable && onClose ? (
          <IconButton
            aria-label="fermer"
            color="inherit"
            size="small"
            onClick={onClose}
          >
            <CloseIcon fontSize="inherit" />
          </IconButton>
        ) : null
      }
      sx={{
        '& .MuiAlert-message': {
          width: '100%'
        },
        ...sx
      }}
      {...props}
    >
      {title && (
        <AlertTitle sx={{ fontWeight: 600 }}>
          {getTitle()}
        </AlertTitle>
      )}
      <Typography variant="body2" component="div">
        {error}
      </Typography>
    </Alert>
  );

  if (variant === 'snackbar') {
    return (
      <Snackbar
        open={!!error}
        autoHideDuration={autoHideDuration}
        onClose={onClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ mt: 8 }} // Marge pour éviter la barre de navigation
      >
        {alertContent}
      </Snackbar>
    );
  }

  return (
    <Collapse in={!!error}>
      <Box sx={{ mb: 2 }}>
        {alertContent}
      </Box>
    </Collapse>
  );
};

/**
 * Hook pour utiliser ErrorAlert avec un état local
 */
export const useErrorAlert = (initialSeverity = 'error') => {
  const [alertState, setAlertState] = React.useState({
    open: false,
    message: '',
    severity: initialSeverity,
    title: null
  });

  const showAlert = React.useCallback((message, severity = initialSeverity, title = null) => {
    setAlertState({
      open: true,
      message,
      severity,
      title
    });
  }, [initialSeverity]);

  const showError = React.useCallback((message, title = 'Erreur') => {
    showAlert(message, 'error', title);
  }, [showAlert]);

  const showWarning = React.useCallback((message, title = 'Attention') => {
    showAlert(message, 'warning', title);
  }, [showAlert]);

  const showInfo = React.useCallback((message, title = 'Information') => {
    showAlert(message, 'info', title);
  }, [showAlert]);

  const showSuccess = React.useCallback((message, title = 'Succès') => {
    showAlert(message, 'success', title);
  }, [showAlert]);

  const hideAlert = React.useCallback(() => {
    setAlertState(prev => ({ ...prev, open: false }));
  }, []);

  const AlertComponent = React.useCallback((props) => (
    <ErrorAlert
      error={alertState.open ? alertState.message : null}
      severity={alertState.severity}
      title={alertState.title}
      onClose={hideAlert}
      {...props}
    />
  ), [alertState, hideAlert]);

  return {
    alertState,
    showAlert,
    showError,
    showWarning,
    showInfo,
    showSuccess,
    hideAlert,
    AlertComponent
  };
};

export default ErrorAlert;
