import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  IconButton, TextField, MenuItem, Dialog, DialogTitle, DialogContent, DialogActions, Chip, Tooltip,
  Grid, Snackbar, Alert, Divider, useTheme, alpha, Card, Stack, Badge, Avatar, InputAdornment, CircularProgress
} from '@mui/material';
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Print as PrintIcon, Email as EmailIcon,
  PictureAsPdf as PdfIcon, Paid as PaidIcon, Search as SearchIcon, Visibility as VisibilityIcon,
  FilterList as FilterListIcon, Receipt as ReceiptIcon, Code as CodeIcon, QrCode as QrCodeIcon
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import FactureCard from '../components/FactureCard';
import EmailDialog from '../components/EmailDialog';
import factureService from '../services/factureService';
import clientService from '../services/clientService';
import { formatDate, formatCurrency, formatStatut } from '../utils/formatters';
import { useAuth } from '../contexts/AuthContext';

const statuts = [
  { value: 'all', label: 'Tous les statuts' },
  { value: 'PAID', label: 'Payée' },
  { value: 'SENT', label: 'Envoyée' },
  { value: 'DRAFT', label: 'Brouillon' },
  { value: 'ACCEPTED', label: 'Acceptée' },
  { value: 'REJECTED', label: 'Refusée' },
  { value: 'CANCELED', label: 'Annulée' }
];

const animationsConteneur = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const animationsElement = { hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 100, damping: 12 } } };

const Factures = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const theme = useTheme();
  const [factures, setFactures] = useState([]);
  const [clients, setClients] = useState([]);
  const [facturesFiltrees, setFacturesFiltrees] = useState([]);
  const [recherche, setRecherche] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('all');
  const [filtreClient, setFiltreClient] = useState('all');
  const [dialogSuppressionOuvert, setDialogSuppressionOuvert] = useState(false);
  const [dialogEmailOuvert, setDialogEmailOuvert] = useState(false);
  const [factureSelectionnee, setFactureSelectionnee] = useState(null);
  const [modeVue, setModeVue] = useState('list');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [generationEnCours, setGenerationEnCours] = useState(null);

  const getPrefixeRoute = () => {
    if (!currentUser) return '/';
    switch (currentUser.role) {
      case 'ADMIN': return '/admin';
      case 'VENDEUR': return '/vendeur';
      case 'RESPONSABLE': return '/responsable';
      case 'ENTREPRISE': return '/entreprise';
      default: return '/client';
    }
  };

  useEffect(() => { 
    chargerFactures(); 
    chargerClients(); 
  }, []);

  useEffect(() => { 
    filtrerFactures(); 
  }, [factures, recherche, filtreStatut, filtreClient]);

  const chargerFactures = async () => {
    try {
      const donnees = await factureService.getFactures();
      setFactures(donnees);
    } catch (erreur) { 
      console.error('Erreur chargement factures:', erreur); 
    }
  };

  const chargerClients = async () => {
    try {
      const donnees = await clientService.getClients();
      setClients(donnees);
    } catch (erreur) { 
      console.error('Erreur chargement clients:', erreur); 
    }
  };

  const filtrerFactures = () => {
    let filtrees = [...factures];
    
    if (recherche) {
      filtrees = filtrees.filter((f) => 
        f.numero.toLowerCase().includes(recherche.toLowerCase()) || 
        (f.clientId && f.clientId.nom.toLowerCase().includes(recherche.toLowerCase()))
      );
    }
    
    if (filtreStatut !== 'all') {
      filtrees = filtrees.filter((f) => f.statut === filtreStatut);
    }
    
    if (filtreClient !== 'all') {
      filtrees = filtrees.filter((f) => f.clientId?._id === filtreClient);
    }
    
    setFacturesFiltrees(filtrees);
  };

  const ouvrirEdition = (facture) => navigate(`${getPrefixeRoute()}/factures/${facture._id}`);
  const ouvrirCreation = () => navigate(`${getPrefixeRoute()}/factures/new`);
  
  const ouvrirDialogSuppression = (facture) => { 
    setFactureSelectionnee(facture); 
    setDialogSuppressionOuvert(true); 
  };
  
  const fermerDialogSuppression = () => { 
    setDialogSuppressionOuvert(false); 
    setFactureSelectionnee(null); 
  };
  
  const supprimerFacture = async () => {
    try {
      await factureService.deleteFacture(factureSelectionnee._id);
      chargerFactures();
      fermerDialogSuppression();
      setSnackbar({ open: true, message: 'Facture supprimée avec succès', severity: 'success' });
    } catch (erreur) { 
      console.error('Erreur suppression:', erreur);
      setSnackbar({ open: true, message: 'Erreur lors de la suppression', severity: 'error' });
    }
  };

  const enregistrerPaiement = async (id) => {
    try {
      await factureService.registerPayment(id);
      chargerFactures();
      setSnackbar({ open: true, message: 'Paiement enregistré avec succès', severity: 'success' });
    } catch (erreur) { 
      console.error('Erreur paiement:', erreur);
      setSnackbar({ open: true, message: 'Erreur lors de l\'enregistrement du paiement', severity: 'error' });
    }
  };

  const ouvrirDialogEmail = (facture) => { 
    setFactureSelectionnee(facture); 
    setDialogEmailOuvert(true); 
  };
  
  const fermerDialogEmail = () => setDialogEmailOuvert(false);

  const envoyerEmail = async (donneesEmail) => {
    try {
      if (!factureSelectionnee) return;
      await factureService.sendEmail(factureSelectionnee._id, donneesEmail);
      setSnackbar({ open: true, message: 'Email envoyé avec succès', severity: 'success' });
      fermerDialogEmail();
    } catch (erreur) {
      setSnackbar({ open: true, message: `Erreur: ${erreur.message}`, severity: 'error' });
      throw erreur;
    }
  };

  const fermerSnackbar = () => setSnackbar({ ...snackbar, open: false });

  const genererPDF = async (id) => {
    try {
      setGenerationEnCours(id);
      await factureService.generatePdf(id);
      setSnackbar({ open: true, message: 'PDF généré avec succès', severity: 'success' });
    } catch (erreur) { 
      setSnackbar({ open: true, message: 'Erreur génération PDF', severity: 'error' }); 
    } finally { 
      setGenerationEnCours(null); 
    }
  };

  const genererXML = async (id) => {
    try {
      setGenerationEnCours(id);
      await factureService.generateXml(id);
      setSnackbar({ open: true, message: 'XML téléchargé avec succès', severity: 'success' });
    } catch (erreur) {
      console.error('Erreur XML:', erreur);
      setSnackbar({ open: true, message: 'Erreur génération XML', severity: 'error' });
    } finally {
      setGenerationEnCours(null);
    }
  };

  const genererQRCode = async (id) => {
    try {
      setGenerationEnCours(id);
      await factureService.generateQrCode(id);
      setSnackbar({ open: true, message: 'QR Code téléchargé avec succès', severity: 'success' });
    } catch (erreur) {
      setSnackbar({ open: true, message: 'Erreur génération QR Code', severity: 'error' });
    } finally {
      setGenerationEnCours(null);
    }
  };

  const imprimerFacture = async (id) => {
    try {
      setGenerationEnCours(id);
      await factureService.printFacture(id);
    } catch (erreur) { 
      console.error('Erreur impression:', erreur);
      setSnackbar({ open: true, message: 'Erreur impression', severity: 'error' });
    } finally { 
      setGenerationEnCours(null); 
    }
  };

  return (
    <Box component={motion.div} initial="hidden" animate="visible" variants={animationsConteneur} sx={{ p: 3 }}>
      {/* En-tête */}
      <Card component={motion.div} variants={animationsElement} elevation={0} sx={{ 
        mb: 4, p: 3, 
        background: `linear-gradient(90deg, ${alpha(theme.palette.primary.main, 0.05)} 0%, ${alpha(theme.palette.primary.main, 0.1)} 100%)`, 
        borderRadius: 3, 
        border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}` 
      }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Avatar sx={{ bgcolor: alpha(theme.palette.primary.main, 0.1), color: theme.palette.primary.main, width: 48, height: 48, mr: 2 }}>
              <ReceiptIcon fontSize="medium" />
            </Avatar>
            <Box>
              <Typography variant="h4" fontWeight="bold" color="primary.main">Gestion des Factures</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Créez, modifiez et gérez vos factures
              </Typography>
            </Box>
          </Box>
          <Button 
            variant="contained" 
            color="primary" 
            startIcon={<AddIcon />} 
            onClick={ouvrirCreation} 
            sx={{ borderRadius: 2, px: 3, py: 1 }}
          >
            Nouvelle Facture
          </Button>
        </Box>
      </Card>

      {/* Filtres */}
      <Card component={motion.div} variants={animationsElement} elevation={1} sx={{ mb: 3, p: 2, borderRadius: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <TextField 
            variant="outlined" 
            placeholder="Rechercher par numéro, client..." 
            size="small" 
            fullWidth 
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon color="action" /></InputAdornment> }} 
            value={recherche} 
            onChange={(e) => setRecherche(e.target.value)} 
            sx={{ maxWidth: { xs: '100%', sm: 400 } }}
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ flexGrow: 0 }}>
            <TextField 
              select 
              label="Statut" 
              variant="outlined" 
              size="small" 
              value={filtreStatut} 
              onChange={(e) => setFiltreStatut(e.target.value)} 
              sx={{ minWidth: 150 }}
            >
              {statuts.map((option) => (
                <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
              ))}
            </TextField>
            <TextField 
              select 
              label="Client" 
              variant="outlined" 
              size="small" 
              value={filtreClient} 
              onChange={(e) => setFiltreClient(e.target.value)} 
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="all">Tous les clients</MenuItem>
              {clients.map((client) => (
                <MenuItem key={client._id} value={client._id}>{client.nom}</MenuItem>
              ))}
            </TextField>
            <Stack direction="row" spacing={1}>
              <Button 
                variant={modeVue === 'list' ? 'contained' : 'outlined'} 
                onClick={() => setModeVue('list')} 
                sx={{ borderRadius: 2, minWidth: 80 }}
              >
                Liste
              </Button>
              <Button 
                variant={modeVue === 'card' ? 'contained' : 'outlined'} 
                onClick={() => setModeVue('card')} 
                sx={{ borderRadius: 2, minWidth: 80 }}
              >
                Cartes
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Card>

      {/* Vue Liste */}
      {modeVue === 'list' ? (
        <Card component={motion.div} variants={animationsElement} elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: alpha(theme.palette.primary.main, 0.05) }}>
                  <TableCell sx={{ fontWeight: 'bold', py: 2 }}>Numéro</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', py: 2 }}>Client</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', py: 2 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', py: 2 }}>Montant</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', py: 2 }}>Statut</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', py: 2 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {facturesFiltrees.map((facture) => (
                  <TableRow key={facture._id} hover>
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2" fontWeight="medium">{facture.numero || 'N/A'}</Typography>
                    </TableCell>
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2">{facture.clientId ? facture.clientId.nom : 'N/A'}</Typography>
                    </TableCell>
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2">{formatDate(facture.dateEmission)}</Typography>
                    </TableCell>
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2" fontWeight="medium">{formatCurrency(facture.total)}</Typography>
                    </TableCell>
                    <TableCell sx={{ py: 2 }}>
                      <Chip 
                        label={formatStatut(facture.statut)} 
                        color={facture.statut === 'PAID' ? 'success' : facture.statut === 'DRAFT' ? 'info' : 'warning'} 
                        size="small" 
                      />
                    </TableCell>
                    <TableCell sx={{ py: 1.5 }}>
                      <Stack direction="row" spacing={0.5}>
                        <Tooltip title="Modifier">
                          <IconButton onClick={() => ouvrirEdition(facture)} color="primary" size="small">
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        
                        <Tooltip title="Supprimer">
                          <IconButton onClick={() => ouvrirDialogSuppression(facture)} color="error" size="small">
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        
                        {facture.statut !== 'PAID' && (
                          <Tooltip title="Enregistrer paiement">
                            <IconButton onClick={() => enregistrerPaiement(facture._id)} color="success" size="small">
                              <PaidIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        
                        <Tooltip title="Générer PDF">
                          <IconButton 
                            onClick={() => genererPDF(facture._id)} 
                            disabled={generationEnCours === facture._id} 
                            size="small"
                          >
                            {generationEnCours === facture._id ? <CircularProgress size={16} /> : <PdfIcon fontSize="small" />}
                          </IconButton>
                        </Tooltip>
                        
                        <Tooltip title="Télécharger XML">
                          <IconButton 
                            onClick={() => genererXML(facture._id)} 
                            disabled={generationEnCours === facture._id} 
                            size="small"
                            sx={{ color: theme.palette.info.main }}
                          >
                            {generationEnCours === facture._id ? <CircularProgress size={16} /> : <CodeIcon fontSize="small" />}
                          </IconButton>
                        </Tooltip>
                        
                        
                        <Tooltip title="Envoyer par email">
                          <IconButton 
                            onClick={() => ouvrirDialogEmail(facture)} 
                            size="small"
                            sx={{ color: theme.palette.success.main }}
                          >
                            <EmailIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        
                        <Tooltip title="Imprimer">
                          <IconButton 
                            onClick={() => imprimerFacture(facture._id)} 
                            disabled={generationEnCours === facture._id} 
                            size="small"
                          >
                            {generationEnCours === facture._id ? <CircularProgress size={16} /> : <PrintIcon fontSize="small" />}
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      ) : (
        // Vue Cartes
        <Box component={motion.div} variants={animationsElement}>
          <Grid container spacing={3}>
            {facturesFiltrees.map((facture) => (
              <Grid item xs={12} sm={6} md={4} key={facture._id} component={motion.div} variants={animationsElement}>
                <FactureCard
                  facture={facture}
                  onEdit={() => ouvrirEdition(facture)}
                  onDelete={() => ouvrirDialogSuppression(facture)}
                  onPdf={() => genererPDF(facture._id)}
                  onXml={() => genererXML(facture._id)}
                  onQrCode={() => genererQRCode(facture._id)}
                  onEmail={() => ouvrirDialogEmail(facture)}
                  onPrint={() => imprimerFacture(facture._id)}
                  onPayment={facture.statut !== 'PAID' ? () => enregistrerPaiement(facture._id) : null}
                  isGenerating={generationEnCours === facture._id}
                />
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* État vide */}
      {facturesFiltrees.length === 0 && (
        <Card component={motion.div} variants={animationsElement} sx={{ p: 5, textAlign: 'center', borderRadius: 2 }}>
          <Avatar sx={{ width: 70, height: 70, margin: '0 auto', backgroundColor: alpha(theme.palette.primary.main, 0.1), color: theme.palette.primary.main }}>
            <ReceiptIcon sx={{ fontSize: 40 }} />
          </Avatar>
          <Typography variant="h6" gutterBottom>Aucune facture trouvée</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Aucune facture ne correspond à vos critères de recherche.
          </Typography>
          <Button variant="contained" color="primary" startIcon={<AddIcon />} onClick={ouvrirCreation}>
            Créer une facture
          </Button>
        </Card>
      )}

      {/* Dialog de suppression */}
      <Dialog open={dialogSuppressionOuvert} onClose={fermerDialogSuppression}>
        <DialogTitle>Confirmer la suppression</DialogTitle>
        <DialogContent>
          <Typography>
            Êtes-vous sûr de vouloir supprimer la facture <strong>{factureSelectionnee?.numero}</strong> ?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Cette action est irréversible.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={fermerDialogSuppression}>Annuler</Button>
          <Button onClick={supprimerFacture} color="error" variant="contained">Supprimer</Button>
        </DialogActions>
      </Dialog>

      {/* Dialog d'envoi d'email */}
      <EmailDialog 
        open={dialogEmailOuvert} 
        onClose={fermerDialogEmail} 
        onSend={envoyerEmail} 
        documentType="facture" 
        documentNumber={factureSelectionnee?.numero} 
        recipientEmail={factureSelectionnee?.clientId?.email} 
      />

      {/* Snackbar notifications */}
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={6000} 
        onClose={fermerSnackbar} 
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={fermerSnackbar} severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Factures;