import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, Card, CardContent, Button, TextField, InputAdornment,
  IconButton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Chip, Tooltip, CircularProgress, Avatar, Snackbar, Alert, FormControl,
  InputLabel, Select, MenuItem, useTheme, alpha
} from '@mui/material';
import { motion } from 'framer-motion';
import {
  Search as SearchIcon, PictureAsPdf as PdfIcon, Print as PrintIcon,
  Receipt as ReceiptIcon, Code as CodeIcon, QrCode as QrCodeIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import factureService from '../services/factureService';
import { formatDate, formatCurrency, formatStatut } from '../utils/formatters';
import FactureCard from '../components/FactureCard';

const ClientFactures = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [chargement, setChargement] = useState(true);
  const [factures, setFactures] = useState([]);
  const [facturesFiltrees, setFacturesFiltrees] = useState([]);
  const [recherche, setRecherche] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('all');
  const [modeVue, setModeVue] = useState('list');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [generationEnCours, setGenerationEnCours] = useState(null);

  useEffect(() => {
    const chargerFactures = async () => {
      try {
        setChargement(true);
        const reponse = await factureService.getFactures();
        
        // Filtrer les factures du client connecté
        const facturesClient = reponse.filter(facture => {
          if (!facture.clientId) return false;
          let idFactureClient = typeof facture.clientId === 'object' ? facture.clientId._id?.toString() : facture.clientId?.toString();
          let idUtilisateurClient = typeof currentUser.clientId === 'object' ? currentUser.clientId._id?.toString() : currentUser.clientId?.toString();
          return idFactureClient === idUtilisateurClient;
        });
        
        setFactures(facturesClient);
        setFacturesFiltrees(facturesClient);
        setChargement(false);
      } catch (erreur) {
        console.error('Erreur chargement:', erreur);
        setSnackbar({ open: true, message: 'Erreur chargement des factures', severity: 'error' });
        setChargement(false);
      }
    };
    
    if (currentUser) {
      chargerFactures();
    }
  }, [currentUser]);

  useEffect(() => {
    let filtrees = [...factures];
    
    if (recherche) {
      filtrees = filtrees.filter(f => 
        f.numero.toLowerCase().includes(recherche.toLowerCase())
      );
    }
    
    if (filtreStatut !== 'all') {
      filtrees = filtrees.filter(f => f.statut === filtreStatut);
    }
    
    setFacturesFiltrees(filtrees);
  }, [recherche, filtreStatut, factures]);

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

  if (chargement) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box component={motion.div} initial={{ opacity: 0 }} animate={{ opacity: 1 }} sx={{ p: 3 }}>
      {/* En-tête */}
      <Card sx={{ 
        mb: 4, p: 3, 
        background: `linear-gradient(90deg, ${alpha(theme.palette.primary.main, 0.05)} 0%, ${alpha(theme.palette.primary.main, 0.1)} 100%)`, 
        borderRadius: 3 
      }}>
        <Typography variant="h4" fontWeight="bold" color="primary.main">Mes Factures</Typography>
        <Typography variant="body2" color="text.secondary">
          Consultez et téléchargez vos factures
        </Typography>
      </Card>

      {/* Filtres */}
      <Card sx={{ mb: 3, p: 2, borderRadius: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField 
            placeholder="Rechercher par numéro..." 
            size="small" 
            value={recherche} 
            onChange={(e) => setRecherche(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }}
            sx={{ minWidth: 250 }}
          />
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Statut</InputLabel>
            <Select value={filtreStatut} onChange={(e) => setFiltreStatut(e.target.value)} label="Statut">
              <MenuItem value="all">Tous</MenuItem>
              <MenuItem value="SENT">Envoyée</MenuItem>
              <MenuItem value="PAID">Payée</MenuItem>
              <MenuItem value="ACCEPTED">Acceptée</MenuItem>
              <MenuItem value="REJECTED">Refusée</MenuItem>
            </Select>
          </FormControl>
          <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
            <Button 
              variant={modeVue === 'list' ? 'contained' : 'outlined'} 
              onClick={() => setModeVue('list')} 
              size="small"
            >
              Liste
            </Button>
            <Button 
              variant={modeVue === 'grid' ? 'contained' : 'outlined'} 
              onClick={() => setModeVue('grid')} 
              size="small"
            >
              Grille
            </Button>
          </Box>
        </Box>
      </Card>

      {/* Vue Liste */}
      {modeVue === 'list' ? (
        <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: alpha(theme.palette.primary.main, 0.05) }}>
                <TableCell sx={{ fontWeight: 'bold' }}>N° Facture</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Date</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Montant TTC</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Statut</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {facturesFiltrees.map((facture) => (
                <TableRow key={facture._id} hover>
                  <TableCell>
                    <Typography fontWeight="medium">{facture.numero}</Typography>
                  </TableCell>
                  <TableCell>{formatDate(facture.dateEmission)}</TableCell>
                  <TableCell>
                    <Typography fontWeight="bold" color="primary.main">
                      {formatCurrency(facture.total)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={formatStatut(facture.statut)} 
                      size="small" 
                      color={facture.statut === 'PAID' ? 'success' : facture.statut === 'ACCEPTED' ? 'info' : 'default'}
                    />
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <Tooltip title="Télécharger PDF">
                        <IconButton 
                          size="small" 
                          onClick={() => genererPDF(facture._id)} 
                          disabled={generationEnCours === facture._id}
                          sx={{ color: theme.palette.error.main }}
                        >
                          {generationEnCours === facture._id ? <CircularProgress size={16} /> : <PdfIcon fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                      
                      <Tooltip title="Télécharger XML">
                        <IconButton 
                          size="small" 
                          onClick={() => genererXML(facture._id)} 
                          disabled={generationEnCours === facture._id}
                          sx={{ color: theme.palette.info.main }}
                        >
                          {generationEnCours === facture._id ? <CircularProgress size={16} /> : <CodeIcon fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                      
                      <Tooltip title="Télécharger QR Code">
                        <IconButton 
                          size="small" 
                          onClick={() => genererQRCode(facture._id)} 
                          disabled={generationEnCours === facture._id}
                          sx={{ color: theme.palette.warning.main }}
                        >
                          {generationEnCours === facture._id ? <CircularProgress size={16} /> : <QrCodeIcon fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                      
                      <Tooltip title="Imprimer">
                        <IconButton 
                          size="small" 
                          onClick={() => imprimerFacture(facture._id)} 
                          disabled={generationEnCours === facture._id}
                        >
                          {generationEnCours === facture._id ? <CircularProgress size={16} /> : <PrintIcon fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        // Vue Grille
        <Grid container spacing={3}>
          {facturesFiltrees.map((facture) => (
            <Grid item xs={12} sm={6} md={4} key={facture._id}>
              <FactureCard
                facture={facture}
                isClient={true}
                onPdf={() => genererPDF(facture._id)}
                onXml={() => genererXML(facture._id)}
                onQrCode={() => genererQRCode(facture._id)}
                onPrint={() => imprimerFacture(facture._id)}
                isGenerating={generationEnCours === facture._id}
                onClick={() => navigate(`/client/factures/${facture._id}`)}
              />
            </Grid>
          ))}
        </Grid>
      )}

      {/* État vide */}
      {facturesFiltrees.length === 0 && (
        <Card sx={{ p: 5, textAlign: 'center', borderRadius: 2 }}>
          <Avatar sx={{ width: 70, height: 70, margin: '0 auto', bgcolor: alpha(theme.palette.primary.main, 0.1), color: theme.palette.primary.main }}>
            <ReceiptIcon sx={{ fontSize: 40 }} />
          </Avatar>
          <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
            Aucune facture trouvée
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Vous n'avez aucune facture pour le moment.
          </Typography>
        </Card>
      )}

      {/* Snackbar */}
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={5000} 
        onClose={() => setSnackbar({ ...snackbar, open: false })} 
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ClientFactures;