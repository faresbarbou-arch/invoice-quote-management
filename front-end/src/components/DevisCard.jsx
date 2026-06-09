import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Divider,
  Box,
  Stack,
  IconButton,
  useTheme,
  alpha,
  Avatar,
  Tooltip
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Print as PrintIcon,
  Email as EmailIcon,
  PictureAsPdf as PdfIcon,
  Receipt as ConvertIcon,
  Visibility as VisibilityIcon,
  Person as PersonIcon,
  CalendarToday as CalendarIcon,
  AccessTime as TimeIcon,
  Description as DescriptionIcon
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import StatutBadge from './StatutBadge';
import { formatDate, formatCurrency, formatStatut } from '../utils/formatters';

const DevisCard = ({
  devis,
  onEdit,
  onDelete,
  onConvert,
  onPdf,
  onEmail,
  onPrint,
  isEntreprise = false
}) => {
  const theme = useTheme();

  const getStatusColor = (status) => {
    switch(status) {
      case 'ACCEPTED':
      case 'ACCEPTÉ':
        return theme.palette.success.main;
      case 'REJECTED':
      case 'REFUSÉ':
        return theme.palette.error.main;
      case 'EXPIRED':
      case 'EXPIRÉ':
        return theme.palette.error.main;
      case 'DRAFT':
      case 'BROUILLON':
        return theme.palette.info.main;
      default:
        return theme.palette.warning.main;
    }
  };

  const getStatusBgColor = (status) => {
    return alpha(getStatusColor(status), 0.1);
  };

  return (
    <Card
      component={motion.div}
      whileHover={{
        y: -5,
        boxShadow: '0 10px 30px rgba(0,0,0,0.12)',
        transition: { duration: 0.3 }
      }}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 2,
        overflow: 'hidden',
        boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '4px',
          background: getStatusColor(devis.statut)
        }
      }}
    >
      <Box sx={{
        p: 2,
        pb: 1,
        background: alpha(getStatusColor(devis.statut), 0.05),
        borderBottom: `1px solid ${alpha(getStatusColor(devis.statut), 0.1)}`
      }}>
        <Box sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Avatar
              sx={{
                width: 32,
                height: 32,
                mr: 1.5,
                bgcolor: getStatusBgColor(devis.statut),
                color: getStatusColor(devis.statut)
              }}
            >
              <DescriptionIcon fontSize="small" />
            </Avatar>
            <Typography variant="h6" fontWeight="bold">
              {devis.numero}
            </Typography>
          </Box>
          <Chip
            label={formatStatut(devis.statut)}
            size="small"
            sx={{
              fontWeight: 'medium',
              bgcolor: getStatusBgColor(devis.statut),
              color: getStatusColor(devis.statut),
              borderRadius: 1
            }}
          />
        </Box>
      </Box>

      <CardContent sx={{ flexGrow: 1, p: 2 }}>
        <Box sx={{ mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 1 }}>
            <PersonIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1, mt: 0.5 }} />
            <Box>
              <Typography variant="body2" color="text.primary">
                <span style={{ fontWeight: 500 }}>Client:</span> {devis.clientId?.nom || (devis.estDemandeClient ? 'Demande client' : 'Non spécifié')}
              </Typography>
              {devis.clientId?.email && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', ml: 0.5 }}>
                  {devis.clientId.email}
                </Typography>
              )}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
            <CalendarIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1 }} />
            <Typography variant="body2" color="text.primary">
              <span style={{ fontWeight: 500 }}>Créé le:</span> {formatDate(devis.dateCréation)}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <TimeIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1 }} />
            <Typography variant="body2" color="text.primary">
              <span style={{ fontWeight: 500 }}>Validité:</span> {formatDate(new Date(devis.dateCréation).setDate(
                new Date(devis.dateCréation).getDate() + 30
              ))}
            </Typography>
          </Box>
        </Box>

        <Divider sx={{ my: 2 }} />

        <Box sx={{
          p: 1.5,
          borderRadius: 1,
          bgcolor: alpha(theme.palette.primary.main, 0.03),
          border: `1px solid ${alpha(theme.palette.primary.main, 0.08)}`
        }}>
          <Box sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <Typography variant="body1" fontWeight="medium">Montant total:</Typography>
            <Typography variant="body1" sx={{ fontSize: '0.9rem', fontWeight: 'normal', color: 'primary.main' }}>
              {devis.statut === 'WAITING_APPROVAL' ? 'À déterminer' : formatCurrency(devis.total)}
            </Typography>
          </Box>
        </Box>
      </CardContent>

      <Box sx={{ p: 2, pt: 0, bgcolor: alpha(theme.palette.background.default, 0.5) }}>
        {!isEntreprise ? (
          <>
            <Stack direction="row" spacing={1} justifyContent="space-between" sx={{ mb: 1.5 }}>
              <Tooltip title="Modifier">
                <IconButton
                  size="small"
                  onClick={onEdit}
                  color="primary"
                  sx={{
                    bgcolor: alpha(theme.palette.primary.main, 0.1),
                    '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.2) }
                  }}
                >
                  <EditIcon fontSize="small" />
                </IconButton>
              </Tooltip>

              {onDelete && (
                <Tooltip title="Supprimer">
                  <IconButton
                    size="small"
                    onClick={onDelete}
                    color="error"
                    sx={{
                      bgcolor: alpha(theme.palette.error.main, 0.1),
                      '&:hover': { bgcolor: alpha(theme.palette.error.main, 0.2) }
                    }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}

              {onConvert && (
                <Tooltip title="Convertir en facture">
                  <span>
                    <IconButton
                      size="small"
                      onClick={onConvert}
                      color="success"
                      disabled={devis.statut !== 'ACCEPTED' && devis.statut !== 'ACCEPTÉ'}
                      sx={{
                        bgcolor: alpha(theme.palette.success.main, 0.1),
                        '&:hover': { bgcolor: alpha(theme.palette.success.main, 0.2) },
                        '&.Mui-disabled': {
                          bgcolor: alpha(theme.palette.action.disabled, 0.1),
                          color: theme.palette.action.disabled
                        }
                      }}
                    >
                      <ConvertIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              )}
            </Stack>

            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                startIcon={<PdfIcon />}
                onClick={onPdf}
                variant="outlined"
                fullWidth
                sx={{
                  borderRadius: 1.5,
                  textTransform: 'none',
                  borderColor: alpha(theme.palette.text.primary, 0.2),
                  color: theme.palette.text.primary,
                  '&:hover': {
                    borderColor: theme.palette.primary.main,
                    bgcolor: alpha(theme.palette.primary.main, 0.05)
                  }
                }}
              >
                PDF
              </Button>
              <Button
                size="small"
                startIcon={<EmailIcon />}
                onClick={onEmail}
                variant="outlined"
                fullWidth
                sx={{
                  borderRadius: 1.5,
                  textTransform: 'none',
                  borderColor: alpha(theme.palette.info.main, 0.5),
                  color: theme.palette.info.main,
                  '&:hover': {
                    borderColor: theme.palette.info.main,
                    bgcolor: alpha(theme.palette.info.main, 0.05)
                  }
                }}
              >
                Email
              </Button>
              <Button
                size="small"
                startIcon={<PrintIcon />}
                onClick={onPrint}
                variant="outlined"
                fullWidth
                sx={{
                  borderRadius: 1.5,
                  textTransform: 'none',
                  borderColor: alpha(theme.palette.text.primary, 0.2),
                  color: theme.palette.text.primary,
                  '&:hover': {
                    borderColor: theme.palette.primary.main,
                    bgcolor: alpha(theme.palette.primary.main, 0.05)
                  }
                }}
              >
                Imprimer
              </Button>
            </Stack>
          </>
        ) : (
          <>
            <Stack direction="row" spacing={1} justifyContent="center" sx={{ mb: 1.5 }}>
              <Button
                size="small"
                onClick={onEdit}
                variant="contained"
                color="primary"
                fullWidth
                startIcon={<VisibilityIcon />}
                sx={{
                  borderRadius: 1.5,
                  textTransform: 'none',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                }}
              >
                Voir détails
              </Button>
            </Stack>

            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                startIcon={<PdfIcon />}
                onClick={onPdf}
                variant="outlined"
                fullWidth
                sx={{
                  borderRadius: 1.5,
                  textTransform: 'none',
                  borderColor: alpha(theme.palette.text.primary, 0.2),
                  color: theme.palette.text.primary,
                  '&:hover': {
                    borderColor: theme.palette.primary.main,
                    bgcolor: alpha(theme.palette.primary.main, 0.05)
                  }
                }}
              >
                PDF
              </Button>
              <Button
                size="small"
                startIcon={<PrintIcon />}
                onClick={onPrint}
                variant="outlined"
                fullWidth
                sx={{
                  borderRadius: 1.5,
                  textTransform: 'none',
                  borderColor: alpha(theme.palette.text.primary, 0.2),
                  color: theme.palette.text.primary,
                  '&:hover': {
                    borderColor: theme.palette.primary.main,
                    bgcolor: alpha(theme.palette.primary.main, 0.05)
                  }
                }}
              >
                Imprimer
              </Button>
            </Stack>
          </>
        )}
      </Box>
    </Card>
  );
};

export default DevisCard;