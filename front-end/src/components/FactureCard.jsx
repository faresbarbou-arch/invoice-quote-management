import React, { useState } from 'react';
import {
  Card, CardContent, CardActions, Typography, Box, Chip, IconButton, Tooltip,
  alpha, useTheme, CircularProgress, Dialog, DialogTitle, DialogContent,
  DialogActions, Button, TextField, Divider
} from '@mui/material';
import {
  Visibility as VisibilityIcon, PictureAsPdf as PdfIcon, Print as PrintIcon,
  Code as CodeIcon, QrCode as QrCodeIcon, Receipt as ReceiptIcon, Email as EmailIcon,
  Edit as EditIcon, Delete as DeleteIcon, Paid as PaidIcon
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { formatDate, formatCurrency, formatStatut } from '../utils/formatters';

const FactureCard = ({ 
  facture, 
  onEdit, 
  onDelete, 
  onPdf, 
  onXml, 
  onQrCode, 
  onEmail, 
  onPrint, 
  onPayment,
  isClient = false, 
  onClick, 
  isGenerating = false 
}) => {
  const theme = useTheme();
  const [dialogEmailOuvert, setDialogEmailOuvert] = useState(false);
  const [donneesEmail, setDonneesEmail] = useState({
    destinataire: facture?.clientId?.email || '',
    sujet: `Facture ${facture?.numero || ''}`,
    message: `Bonjour,\n\nVeuillez trouver ci-joint la facture ${facture?.numero || ''}.\n\nCordialement,\nTUNISIE TRADENET`
  });

  const getCouleurStatut = (statut) => {
    switch (statut) {
      case 'PAID': return 'success';
      case 'ACCEPTED': return 'info';
      case 'SENT': return 'primary';
      case 'DRAFT': return 'default';
      case 'REFUSEE': 
      case 'ANNULEE': return 'error';
      default: return 'warning';
    }
  };

  const handleEnvoyerEmail = async () => {
    if (onEmail) {
      await onEmail(donneesEmail);
      setDialogEmailOuvert(false);
    }
  };

  if (!facture) return null;

  return (
    <>
      <motion.div whileHover={{ y: -5 }} transition={{ type: 'spring', stiffness: 300 }}>
        <Card
          sx={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 3,
            cursor: onClick ? 'pointer' : 'default',
            transition: 'all 0.2s ease',
            position: 'relative',
            overflow: 'visible',
            '&:hover': {
              boxShadow: theme.shadows[8],
              borderColor: alpha(theme.palette.primary.main, 0.3)
            }
          }}
          onClick={onClick}
        >
          {/* Badge de statut */}
          <Box sx={{ position: 'absolute', top: -10, right: 10, zIndex: 1 }}>
            <Chip 
              label={formatStatut(facture.statut)} 
              color={getCouleurStatut(facture.statut)} 
              size="small" 
              sx={{ fontWeight: 'bold', fontSize: '0.7rem', boxShadow: theme.shadows[2] }} 
            />
          </Box>

          <CardContent sx={{ flexGrow: 1, p: 2.5 }}>
            {/* En-tête de la carte */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <ReceiptIcon sx={{ color: theme.palette.primary.main, fontSize: 24 }} />
                <Typography variant="h6" fontWeight="bold" color="primary.main">
                  {facture.numero || 'N/A'}
                </Typography>
              </Box>
            </Box>

            {/* Date */}
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              Date: {formatDate(facture.dateEmission)}
            </Typography>

            {/* Client (si pas mode client) */}
            {!isClient && facture.clientId && (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                Client: {facture.clientId.nom}
              </Typography>
            )}

            <Divider sx={{ my: 1.5 }} />

            {/* Montants */}
            <Box sx={{ mt: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="body2" color="text.secondary">Total HT:</Typography>
                <Typography variant="body2" fontWeight="medium">
                  {formatCurrency(facture.totalHT || 0)}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="body2" color="text.secondary">TVA:</Typography>
                <Typography variant="body2" fontWeight="medium">
                  {formatCurrency(facture.montantTVA || 0)}
                </Typography>
              </Box>
              <Divider sx={{ my: 1 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
                <Typography variant="subtitle1" fontWeight="bold" color="primary.main">
                  Total TTC:
                </Typography>
                <Typography variant="h6" fontWeight="bold" color="primary.main">
                  {formatCurrency(facture.total)}
                </Typography>
              </Box>
            </Box>
          </CardContent>

          {/* Actions */}
          <CardActions sx={{ p: 2, pt: 0, justifyContent: 'center', flexWrap: 'wrap', gap: 0.5 }}>
            {onClick && (
              <Tooltip title="Voir détails">
                <IconButton 
                  size="small" 
                  onClick={(e) => { e.stopPropagation(); onClick(); }} 
                  sx={{ color: theme.palette.primary.main }}
                >
                  <VisibilityIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            
            {onEdit && !isClient && (
              <Tooltip title="Modifier">
                <IconButton size="small" onClick={(e) => { e.stopPropagation(); onEdit(); }} color="primary">
                  <EditIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            
            {onDelete && !isClient && (
              <Tooltip title="Supprimer">
                <IconButton size="small" onClick={(e) => { e.stopPropagation(); onDelete(); }} color="error">
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            
            {onPayment && (
              <Tooltip title="Enregistrer paiement">
                <IconButton size="small" onClick={(e) => { e.stopPropagation(); onPayment(); }} color="success">
                  <PaidIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            
            {onPdf && (
              <Tooltip title="Télécharger PDF">
                <IconButton 
                  size="small" 
                  onClick={(e) => { e.stopPropagation(); onPdf(); }} 
                  disabled={isGenerating}
                  sx={{ color: theme.palette.error.main }}
                >
                  {isGenerating ? <CircularProgress size={16} /> : <PdfIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
            )}
            
            {onXml && (
              <Tooltip title="Télécharger XML">
                <IconButton 
                  size="small" 
                  onClick={(e) => { e.stopPropagation(); onXml(); }} 
                  disabled={isGenerating}
                  sx={{ color: theme.palette.info.main }}
                >
                  {isGenerating ? <CircularProgress size={16} /> : <CodeIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
            )}
            
            {onQrCode && (
              <Tooltip title="Télécharger QR Code">
                <IconButton 
                  size="small" 
                  onClick={(e) => { e.stopPropagation(); onQrCode(); }} 
                  disabled={isGenerating}
                  sx={{ color: theme.palette.warning.main }}
                >
                  {isGenerating ? <CircularProgress size={16} /> : <QrCodeIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
            )}
            
            {onPrint && (
              <Tooltip title="Imprimer">
                <IconButton 
                  size="small" 
                  onClick={(e) => { e.stopPropagation(); onPrint(); }} 
                  disabled={isGenerating}
                >
                  {isGenerating ? <CircularProgress size={16} /> : <PrintIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
            )}
            
            {onEmail && (
              <Tooltip title="Envoyer par email">
                <IconButton 
                  size="small" 
                  onClick={(e) => { e.stopPropagation(); setDialogEmailOuvert(true); }} 
                  sx={{ color: theme.palette.success.main }}
                >
                  <EmailIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </CardActions>
        </Card>
      </motion.div>
      
      {/* Dialog d'envoi d'email */}
      <Dialog open={dialogEmailOuvert} onClose={() => setDialogEmailOuvert(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Envoyer la facture par email</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Destinataire"
            value={donneesEmail.destinataire}
            onChange={(e) => setDonneesEmail({ ...donneesEmail, destinataire: e.target.value })}
            margin="normal"
            type="email"
            required
          />
          <TextField
            fullWidth
            label="Sujet"
            value={donneesEmail.sujet}
            onChange={(e) => setDonneesEmail({ ...donneesEmail, sujet: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Message"
            value={donneesEmail.message}
            onChange={(e) => setDonneesEmail({ ...donneesEmail, message: e.target.value })}
            margin="normal"
            multiline
            rows={4}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogEmailOuvert(false)}>Annuler</Button>
          <Button onClick={handleEnvoyerEmail} variant="contained" color="primary">
            Envoyer
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default FactureCard;