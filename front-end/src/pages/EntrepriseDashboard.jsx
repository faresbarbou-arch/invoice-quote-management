import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Box,
  Typography,
  Grid,
  Paper,
  Card,
  CardContent,
  CardHeader,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  Button,
  Chip,
  Avatar,
  IconButton,
  useTheme,
} from '@mui/material';
import {
  Receipt as ReceiptIcon,
  Description as DescriptionIcon,
  Payment as PaymentIcon,
  ArrowForward as ArrowForwardIcon,
  AttachMoney as MoneyIcon,
  AccountBalance as AccountBalanceIcon,
  Business as BusinessIcon,
  Visibility as VisibilityIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import factureService from '../services/factureService';
import devisService from '../services/devisService';
import { formatCurrency, formatDate, formatStatut } from '../utils/formatters';

// Animations
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      duration: 0.5
    }
  }
};

const EntrepriseDashboard = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    facturesCount: 0,
    devisCount: 0,
    montantDu: 0,
    facturesRecentes: [],
    devisRecents: [],
    paiementsRecents: []
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Récupérer les factures et devis
        const [factures, devis] = await Promise.all([
          factureService.getFactures(),
          devisService.getDevis()
        ]);

        // Les factures et devis sont déjà filtrés côté serveur grâce au middleware
        // Mais on vérifie quand même pour plus de sécurité
        const facturesEntreprise = currentUser.entrepriseId
          ? factures
          : [];

        const devisEntreprise = currentUser.entrepriseId
          ? devis
          : [];

        // Calculer le montant dû (factures non payées)
        const facturesNonPayees = facturesEntreprise.filter(f => f.statut !== 'PAID');
        const montantDu = facturesNonPayees.reduce((sum, f) => sum + f.total, 0);

        // Récupérer les factures récentes (5 dernières)
        const facturesRecentes = [...facturesEntreprise]
          .sort((a, b) => new Date(b.dateEmission) - new Date(a.dateEmission))
          .slice(0, 5);

        // Récupérer les devis récents (5 derniers)
        const devisRecents = [...devisEntreprise]
          .sort((a, b) => new Date(b.dateCréation) - new Date(a.dateCréation))
          .slice(0, 5);

        // Simuler des paiements récents (dans un système réel, cela viendrait de l'API)
        const paiementsRecents = facturesEntreprise
          .filter(f => f.statut === 'PAID')
          .sort((a, b) => new Date(b.dateEmission) - new Date(a.dateEmission))
          .slice(0, 5)
          .map(f => ({
            id: f._id,
            factureId: f._id,
            factureNumero: f.numero,
            montant: f.total,
            date: f.dateEmission, // Dans un système réel, ce serait la date de paiement
            modePaiement: 'Virement bancaire' // Simulé
          }));

        setStats({
          facturesCount: facturesEntreprise.length,
          devisCount: devisEntreprise.length,
          montantDu,
          facturesRecentes,
          devisRecents,
          paiementsRecents
        });

        setLoading(false);
      } catch (error) {
        console.error('Erreur lors de la récupération des données du tableau de bord:', error);
        setLoading(false);
      }
    };

    fetchData();
  }, [currentUser]);

  const handleViewFacture = (id) => {
    navigate(`/entreprise/factures/${id}`);
  };

  const handleViewDevis = (id) => {
    navigate(`/entreprise/devis/${id}`);
  };

  const handleViewPaiement = (factureId) => {
    navigate(`/entreprise/factures/${factureId}`);
  };

  return (
    <Box
      component={motion.div}
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      sx={{ p: 3 }}
    >
      {/* En-tête */}
      <Box
        component={motion.div}
        variants={itemVariants}
        sx={{ mb: 4 }}
      >
        <Typography variant="h4" component="h1" gutterBottom fontWeight="bold">
          Tableau de bord
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Bienvenue, {currentUser?.nom || 'Entreprise'}. Consultez vos factures, devis et paiements.
        </Typography>
      </Box>

      {/* Cartes de statistiques */}
      <Grid container spacing={3} component={motion.div} variants={itemVariants}>
        {/* Carte Factures */}
        <Grid item xs={12} sm={6} md={4}>
          <Paper
            elevation={2}
            sx={{
              p: 3,
              borderRadius: 2,
              height: '100%',
              transition: 'transform 0.3s, box-shadow 0.3s',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: 6
              }
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Avatar
                sx={{
                  bgcolor: theme.palette.primary.main,
                  width: 48,
                  height: 48,
                  mr: 2
                }}
              >
                <ReceiptIcon />
              </Avatar>
              <Box>
                <Typography variant="h6" fontWeight="bold">Factures</Typography>
                <Typography variant="body2" color="text.secondary">Total des factures</Typography>
              </Box>
            </Box>
            <Typography variant="h4" fontWeight="bold" sx={{ mb: 1 }}>
              {stats.facturesCount}
            </Typography>
            <Button
              variant="text"
              endIcon={<ArrowForwardIcon />}
              onClick={() => navigate('/entreprise/factures')}
              sx={{ mt: 1 }}
            >
              Voir toutes les factures
            </Button>
          </Paper>
        </Grid>

        {/* Carte Devis */}
        <Grid item xs={12} sm={6} md={4}>
          <Paper
            elevation={2}
            sx={{
              p: 3,
              borderRadius: 2,
              height: '100%',
              transition: 'transform 0.3s, box-shadow 0.3s',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: 6
              }
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Avatar
                sx={{
                  bgcolor: theme.palette.secondary.main,
                  width: 48,
                  height: 48,
                  mr: 2
                }}
              >
                <DescriptionIcon />
              </Avatar>
              <Box>
                <Typography variant="h6" fontWeight="bold">Devis</Typography>
                <Typography variant="body2" color="text.secondary">Total des devis</Typography>
              </Box>
            </Box>
            <Typography variant="h4" fontWeight="bold" sx={{ mb: 1 }}>
              {stats.devisCount}
            </Typography>
            <Button
              variant="text"
              endIcon={<ArrowForwardIcon />}
              onClick={() => navigate('/entreprise/devis')}
              sx={{ mt: 1 }}
            >
              Voir tous les devis
            </Button>
          </Paper>
        </Grid>

        {/* Carte Montant dû */}
        <Grid item xs={12} sm={6} md={4}>
          <Paper
            elevation={2}
            sx={{
              p: 3,
              borderRadius: 2,
              height: '100%',
              transition: 'transform 0.3s, box-shadow 0.3s',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: 6
              }
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Avatar
                sx={{
                  bgcolor: theme.palette.error.main,
                  width: 48,
                  height: 48,
                  mr: 2
                }}
              >
                <MoneyIcon />
              </Avatar>
              <Box>
                <Typography variant="h6" fontWeight="bold">Montant dû</Typography>
                <Typography variant="body2" color="text.secondary">Factures en attente</Typography>
              </Box>
            </Box>
            <Typography variant="h4" fontWeight="bold" sx={{ mb: 1 }}>
              {formatCurrency(stats.montantDu)}
            </Typography>
            <Button
              variant="text"
              endIcon={<ArrowForwardIcon />}
              onClick={() => navigate('/entreprise/paiements')}
              sx={{ mt: 1 }}
            >
              Gérer les paiements
            </Button>
          </Paper>
        </Grid>
      </Grid>

      {/* Listes récentes */}
      <Grid container spacing={3} sx={{ mt: 2 }} component={motion.div} variants={itemVariants}>
        {/* Factures récentes */}
        <Grid item xs={12} md={4}>
          <Card elevation={2} sx={{ borderRadius: 2 }}>
            <CardHeader
              title="Factures récentes"
              titleTypographyProps={{ variant: 'h6', fontWeight: 'bold' }}
              action={
                <Button
                  size="small"
                  endIcon={<ArrowForwardIcon />}
                  onClick={() => navigate('/entreprise/factures')}
                >
                  Voir tout
                </Button>
              }
            />
            <Divider />
            <CardContent sx={{ p: 0 }}>
              <List>
                {stats.facturesRecentes.length > 0 ? (
                  stats.facturesRecentes.map((facture, index) => (
                    <React.Fragment key={facture._id}>
                      <ListItem button onClick={() => handleViewFacture(facture._id)}>
                        <ListItemText
                          primary={facture.numero}
                          secondary={formatDate(facture.dateEmission)}
                        />
                        <ListItemSecondaryAction>
                          <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <Typography variant="body2" sx={{ mr: 1 }}>
                              {formatCurrency(facture.total)}
                            </Typography>
                            <Chip
                              label={formatStatut(facture.statut)}
                              size="small"
                              color={
                                facture.statut === 'PAID' ? 'success' :
                                facture.statut === 'SENT' ? 'warning' : 'default'
                              }
                              sx={{ mr: 1 }}
                            />
                            <IconButton
                              edge="end"
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewFacture(facture._id);
                              }}
                            >
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        </ListItemSecondaryAction>
                      </ListItem>
                      {index < stats.facturesRecentes.length - 1 && <Divider />}
                    </React.Fragment>
                  ))
                ) : (
                  <ListItem>
                    <ListItemText primary="Aucune facture récente" />
                  </ListItem>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Devis récents */}
        <Grid item xs={12} md={4}>
          <Card elevation={2} sx={{ borderRadius: 2 }}>
            <CardHeader
              title="Devis récents"
              titleTypographyProps={{ variant: 'h6', fontWeight: 'bold' }}
              action={
                <Button
                  size="small"
                  endIcon={<ArrowForwardIcon />}
                  onClick={() => navigate('/entreprise/devis')}
                >
                  Voir tout
                </Button>
              }
            />
            <Divider />
            <CardContent sx={{ p: 0 }}>
              <List>
                {stats.devisRecents.length > 0 ? (
                  stats.devisRecents.map((devis, index) => (
                    <React.Fragment key={devis._id}>
                      <ListItem button onClick={() => handleViewDevis(devis._id)}>
                        <ListItemText
                          primary={devis.numero}
                          secondary={formatDate(devis.dateCréation)}
                        />
                        <ListItemSecondaryAction>
                          <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <Typography variant="body2" sx={{ mr: 1 }}>
                              {formatCurrency(devis.total)}
                            </Typography>
                            <Chip
                              label={formatStatut(devis.statut)}
                              size="small"
                              color={
                                devis.statut === 'ACCEPTED' ? 'success' :
                                devis.statut === 'REJECTED' ? 'error' : 'warning'
                              }
                              sx={{ mr: 1 }}
                            />
                            <IconButton
                              edge="end"
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewDevis(devis._id);
                              }}
                            >
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        </ListItemSecondaryAction>
                      </ListItem>
                      {index < stats.devisRecents.length - 1 && <Divider />}
                    </React.Fragment>
                  ))
                ) : (
                  <ListItem>
                    <ListItemText primary="Aucun devis récent" />
                  </ListItem>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Paiements récents */}
        <Grid item xs={12} md={4}>
          <Card elevation={2} sx={{ borderRadius: 2 }}>
            <CardHeader
              title="Paiements récents"
              titleTypographyProps={{ variant: 'h6', fontWeight: 'bold' }}
              action={
                <Button
                  size="small"
                  endIcon={<ArrowForwardIcon />}
                  onClick={() => navigate('/entreprise/paiements')}
                >
                  Voir tout
                </Button>
              }
            />
            <Divider />
            <CardContent sx={{ p: 0 }}>
              <List>
                {stats.paiementsRecents.length > 0 ? (
                  stats.paiementsRecents.map((paiement, index) => (
                    <React.Fragment key={paiement.id}>
                      <ListItem button onClick={() => handleViewPaiement(paiement.factureId)}>
                        <ListItemText
                          primary={paiement.factureNumero}
                          secondary={formatDate(paiement.date)}
                        />
                        <ListItemSecondaryAction>
                          <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <Typography variant="body2" sx={{ mr: 1 }}>
                              {formatCurrency(paiement.montant)}
                            </Typography>
                            <Chip
                              label={paiement.modePaiement}
                              size="small"
                              color="success"
                              sx={{ mr: 1 }}
                            />
                            <IconButton
                              edge="end"
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewPaiement(paiement.factureId);
                              }}
                            >
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        </ListItemSecondaryAction>
                      </ListItem>
                      {index < stats.paiementsRecents.length - 1 && <Divider />}
                    </React.Fragment>
                  ))
                ) : (
                  <ListItem>
                    <ListItemText primary="Aucun paiement récent" />
                  </ListItem>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default EntrepriseDashboard;
