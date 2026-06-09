import React, { useState } from 'react';
import {
  Box,
  IconButton,
  Tooltip,
  CircularProgress,
  Alert,
  Snackbar
} from '@mui/material';
import {
  PictureAsPdf as PdfIcon,
  Email as EmailIcon,
  Print as PrintIcon
} from '@mui/icons-material';
import bonLivraisonService from '../services/bonLivraisonService';
import EmailDialog from './EmailDialog';

const BonLivraisonActions = ({ bonLivraison, onSuccess, onError }) => {
  const [loading, setLoading] = useState(false);
  const [openEmailDialog, setOpenEmailDialog] = useState(false);
  const [actionType, setActionType] = useState('');

  const handleGeneratePdf = async () => {
    try {
      setLoading(true);
      setActionType('pdf');
      await bonLivraisonService.generatePdf(bonLivraison._id);
      onSuccess?.('PDF généré et téléchargé avec succès');
    } catch (error) {
      console.error('Erreur lors de la génération du PDF:', error);
      onError?.(error.message || 'Erreur lors de la génération du PDF');
    } finally {
      setLoading(false);
      setActionType('');
    }
  };

  const handlePrint = async () => {
    try {
      setLoading(true);
      setActionType('print');
      await bonLivraisonService.print(bonLivraison._id);
      onSuccess?.('Document préparé pour l\'impression');
    } catch (error) {
      console.error('Erreur lors de l\'impression:', error);
      onError?.(error.message || 'Erreur lors de l\'impression');
    } finally {
      setLoading(false);
      setActionType('');
    }
  };

  const handleOpenEmailDialog = () => {
    setOpenEmailDialog(true);
  };

  const handleSendEmail = async (emailData) => {
    try {
      setLoading(true);
      setActionType('email');
      await bonLivraisonService.sendEmail(bonLivraison._id, emailData);
      onSuccess?.('Email envoyé avec succès');
      setOpenEmailDialog(false);
    } catch (error) {
      console.error('Erreur lors de l\'envoi de l\'email:', error);
      onError?.(error.message || 'Erreur lors de l\'envoi de l\'email');
    } finally {
      setLoading(false);
      setActionType('');
    }
  };

  return (
    <Box sx={{ display: 'flex', gap: 0.5 }}>
      {/* PDF Download */}
      <Tooltip title="Télécharger PDF">
        <span>
          <IconButton
            size="small"
            onClick={handleGeneratePdf}
            disabled={loading}
            color="primary"
            sx={{
              '&:hover': {
                backgroundColor: 'primary.light',
                color: 'white'
              }
            }}
          >
            {loading && actionType === 'pdf' ? (
              <CircularProgress size={16} />
            ) : (
              <PdfIcon />
            )}
          </IconButton>
        </span>
      </Tooltip>

      {/* Email */}
      <Tooltip title="Envoyer par email">
        <span>
          <IconButton
            size="small"
            onClick={handleOpenEmailDialog}
            disabled={loading}
            color="secondary"
            sx={{
              '&:hover': {
                backgroundColor: 'secondary.light',
                color: 'white'
              }
            }}
          >
            {loading && actionType === 'email' ? (
              <CircularProgress size={16} />
            ) : (
              <EmailIcon />
            )}
          </IconButton>
        </span>
      </Tooltip>

      {/* Print */}
      <Tooltip title="Imprimer">
        <span>
          <IconButton
            size="small"
            onClick={handlePrint}
            disabled={loading}
            color="info"
            sx={{
              '&:hover': {
                backgroundColor: 'info.light',
                color: 'white'
              }
            }}
          >
            {loading && actionType === 'print' ? (
              <CircularProgress size={16} />
            ) : (
              <PrintIcon />
            )}
          </IconButton>
        </span>
      </Tooltip>

      {/* Email Dialog */}
      <EmailDialog
        open={openEmailDialog}
        onClose={() => setOpenEmailDialog(false)}
        onSend={handleSendEmail}
        documentType="bon-livraison"
        documentNumber={bonLivraison?.numero || ''}
        recipientEmail={bonLivraison?.clientId?.email || ''}
      />
    </Box>
  );
};

export default BonLivraisonActions;
