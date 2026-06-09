import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Button, Box, CircularProgress, Alert
} from '@mui/material';

const EmailDialog = ({ open, onClose, onSend, documentType, documentNumber, recipientEmail }) => {
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTo(recipientEmail || '');
      setSubject(`Facture ${documentNumber}`);
      setMessage(`Bonjour,\n\nVeuillez trouver ci-joint la facture ${documentNumber}.\n\nCordialement,\nTUNISIE TRADENET`);
      setError('');
      setLoading(false);
    }
  }, [open, documentNumber, recipientEmail]);

  const handleSend = async () => {
    if (!to) {
      setError('L\'adresse email du destinataire est requise');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await onSend({ to, subject, message });
      onClose();
    } catch (error) {
      setError(`Erreur lors de l'envoi de l'email: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 2 } }}>
      <DialogTitle>Envoyer la facture par email</DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 2 }}>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <TextField
            label="Destinataire"
            fullWidth
            margin="normal"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="email@example.com"
            required
          />
          <TextField
            label="Sujet"
            fullWidth
            margin="normal"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <TextField
            label="Message"
            fullWidth
            margin="normal"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            multiline
            rows={4}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>Annuler</Button>
        <Button onClick={handleSend} variant="contained" color="primary" disabled={loading}>
          {loading ? <CircularProgress size={24} /> : 'Envoyer'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default EmailDialog;