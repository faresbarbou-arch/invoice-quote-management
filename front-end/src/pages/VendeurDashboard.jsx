import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardHeader,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Button,
  Chip,
  useTheme,
  LinearProgress,
  Tooltip,
  IconButton
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Receipt as ReceiptIcon,
  Description as DescriptionIcon,
  People as PeopleIcon,
  Inventory as InventoryIcon,
  Add as AddIcon,
  ArrowForward as ArrowForwardIcon,
  Visibility as VisibilityIcon,
  AttachMoney as MoneyIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import vendeurService from '../services/vendeurService';
import { formatCurrency, formatDate } from '../utils/formatters';

const VendeurDashboard = () => {
  const theme = useTheme();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    factures: 24,
    devis: 18,
    clients: 12,
    totalRevenue: 15420,
    paidInvoices: 15,
    pendingInvoices: 6,
    overdueInvoices: 3,
    acceptedDevis: 10
  });

  // State for recent items
  const [recentInvoices, setRecentInvoices] = useState([
    { id: 'FACT-2023-001', client: 'Entreprise ABC', date: '15/05/2023', amount: formatCurrency(1250), status: 'Payée' },
    { id: 'FACT-2023-002', client: 'Société XYZ', date: '28/05/2023', amount: formatCurrency(780.50), status: 'En attente' },
    { id: 'FACT-2023-003', client: 'Client 123', date: '10/06/2023', amount: formatCurrency(2340), status: 'En retard' },
  ]);

  const [recentQuotes, setRecentQuotes] = useState([
    { id: 'DEV-2023-001', client: 'Entreprise ABC', date: '10/05/2023', amount: formatCurrency(3450), status: 'Accepté' },
    { id: 'DEV-2023-002', client: 'Nouveau Client', date: '22/05/2023', amount: formatCurrency(1200), status: 'En attente' },
  ]);

  const [recentClients, setRecentClients] = useState([
    { id: 1, name: 'Entreprise ABC', email: 'contact@abc.com', invoices: 5 },
    { id: 2, name: 'Société XYZ', email: 'info@xyz.com', invoices: 3 },
    { id: 3, name: 'Client 123', email: 'client123@mail.com', invoices: 2 },
  ]);

  // Helper function to convert status codes to readable labels
  const getStatusLabel = (status) => {
    switch (status) {
      case 'DRAFT':
        return 'Brouillon';
      case 'SENT':
        return 'En attente';
      case 'PAID':
        return 'Payée';
      case 'CANCELED':
        return 'Annulée';
      case 'OVERDUE':
        return 'En retard';
      case 'ACCEPTED':
        return 'Accepté';
      case 'REJECTED':
        return 'Refusé';
      default:
        return status;
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch dashboard data from the backend
        const [dashboardStats, recentInvoicesData, recentQuotesData, recentClientsData] = await Promise.all([
          vendeurService.getDashboardStats(),
          vendeurService.getRecentInvoices(),
          vendeurService.getRecentQuotes(),
          vendeurService.getRecentClients(),
        ]);

        // Update state with the fetched data
        setStats(dashboardStats);

        // Process the invoice data
        const formattedInvoices = recentInvoicesData.map(invoice => ({
          id: invoice.numero,
          client: invoice.clientId?.nom || 'Client inconnu',
          date: formatDate(invoice.dateEmission),
          amount: formatCurrency(invoice.total),
          status: getStatusLabel(invoice.statut)
        }));

        // Process the quote data
        const formattedQuotes = recentQuotesData.map(quote => ({
          id: quote.numero,
          client: quote.clientId?.nom || 'Client inconnu',
          date: formatDate(quote.dateEmission),
          amount: formatCurrency(quote.total),
          status: getStatusLabel(quote.statut)
        }));

        // Process the client data
        const formattedClients = recentClientsData.map(client => ({
          id: client._id,
          name: client.nom,
          email: client.email,
          invoices: client.invoices
        }));

        // Update state with the processed data
        // If the API call fails, we'll fall back to the mock data
        if (formattedInvoices.length > 0) {
          setRecentInvoices(formattedInvoices);
        }

        if (formattedQuotes.length > 0) {
          setRecentQuotes(formattedQuotes);
        }

        if (formattedClients.length > 0) {
          setRecentClients(formattedClients);
        }

        setLoading(false);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        // If there's an error, we'll use the mock data
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Animation variants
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
        type: "spring",
        stiffness: 100
      }
    }
  };

  // Helper function to get status color
  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'payée':
        return theme.palette.success.main;
      case 'en attente':
        return theme.palette.warning.main;
      case 'en retard':
        return theme.palette.error.main;
      case 'accepté':
        return theme.palette.success.main;
      default:
        return theme.palette.info.main;
    }
  };

  return (
    <Box
      component={motion.div}
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      sx={{ p: 3 }}>
      <Box
        component={motion.div}
        variants={itemVariants}
        sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom fontWeight="bold">
            Bienvenue, {currentUser?.nom || 'Vendeur'}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Voici un aperçu de vos factures, devis et clients.
          </Typography>
        </Box>

        <Box>
          <Tooltip title="Créer une facture">
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => navigate('/vendeur/factures/new')}
              sx={{ borderRadius: 2, mr: 1 }}
            >
              Nouvelle facture
            </Button>
          </Tooltip>

          <Tooltip title="Créer un devis">
            <Button
              variant="outlined"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => navigate('/vendeur/devis/new')}
              sx={{ borderRadius: 2 }}
            >
              Nouveau devis
            </Button>
          </Tooltip>
        </Box>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} component={motion.div} variants={itemVariants}>
        {/* Factures Card */}
        <Grid item xs={12} sm={6} md={3}>
          <Card
            elevation={1}
            sx={{
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: '0 8px 20px rgba(0,0,0,0.1)'
              }
            }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Factures
              </Typography>
              {loading ? (
                <Box sx={{ height: 40, width: '60%', bgcolor: '#f0f0f0', borderRadius: 1, mb: 1, mt: 1 }} />
              ) : (
                <Typography
                  component={motion.h4}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 100, delay: 0.5 }}
                  variant="h4"
                  fontWeight="bold"
                >
                  {stats.factures}
                </Typography>
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                <Chip
                  label="+12% ce mois"
                  size="small"
                  color="success"
                  sx={{
                    height: 20,
                    fontSize: '0.7rem',
                    fontWeight: 'bold'
                  }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Devis Card */}
        <Grid item xs={12} sm={6} md={3}>
          <Card
            elevation={1}
            sx={{
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: '0 8px 20px rgba(0,0,0,0.1)'
              }
            }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Devis
              </Typography>
              {loading ? (
                <Box sx={{ height: 40, width: '60%', bgcolor: '#f0f0f0', borderRadius: 1, mb: 1, mt: 1 }} />
              ) : (
                <Typography
                  component={motion.h4}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 100, delay: 0.5 }}
                  variant="h4"
                  fontWeight="bold"
                >
                  {stats.devis}
                </Typography>
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                <Chip
                  label="+8% ce mois"
                  size="small"
                  color="success"
                  sx={{
                    height: 20,
                    fontSize: '0.7rem',
                    fontWeight: 'bold'
                  }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Clients Card */}
        <Grid item xs={12} sm={6} md={3}>
          <Card
            elevation={1}
            sx={{
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: '0 8px 20px rgba(0,0,0,0.1)'
              }
            }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Clients
              </Typography>
              {loading ? (
                <Box sx={{ height: 40, width: '60%', bgcolor: '#f0f0f0', borderRadius: 1, mb: 1, mt: 1 }} />
              ) : (
                <Typography
                  component={motion.h4}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 100, delay: 0.5 }}
                  variant="h4"
                  fontWeight="bold"
                >
                  {stats.clients}
                </Typography>
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                <Chip
                  label="+15% ce mois"
                  size="small"
                  color="success"
                  sx={{
                    height: 20,
                    fontSize: '0.7rem',
                    fontWeight: 'bold'
                  }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Revenue Card */}
        <Grid item xs={12} sm={6} md={3}>
          <Card
            elevation={1}
            sx={{
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: '0 8px 20px rgba(0,0,0,0.1)'
              }
            }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Chiffre d'affaires
              </Typography>
              {loading ? (
                <Box sx={{ height: 40, width: '60%', bgcolor: '#f0f0f0', borderRadius: 1, mb: 1, mt: 1 }} />
              ) : (
                <Typography
                  component={motion.h4}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 100, delay: 0.5 }}
                  variant="h4"
                  fontWeight="bold"
                >
                  {formatCurrency(stats.totalRevenue)}
                </Typography>
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                <Chip
                  label="+5% ce mois"
                  size="small"
                  color="success"
                  sx={{
                    height: 20,
                    fontSize: '0.7rem',
                    fontWeight: 'bold'
                  }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Content */}
      <Grid container spacing={3} sx={{ mt: 1 }}>
        {/* Recent Invoices */}
        <Grid item xs={12} md={6} component={motion.div} variants={itemVariants}>
          <Card
            elevation={1}
            sx={{
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
              }
            }}>
            <CardHeader
              title="Factures récentes"
              titleTypographyProps={{ variant: 'h6', fontWeight: 'bold' }}
              action={
                <Button
                  endIcon={<ArrowForwardIcon />}
                  size="small"
                  onClick={() => navigate('/vendeur/factures')}
                >
                  Voir tout
                </Button>
              }
            />
            <Divider />
            <List sx={{ p: 0 }}>
              {loading ? (
                Array.from(new Array(3)).map((_, index) => (
                  <ListItem key={index} divider>
                    <Box sx={{ width: '100%', py: 1 }}>
                      <Box sx={{ height: 20, width: '60%', bgcolor: '#f0f0f0', borderRadius: 1, mb: 1 }} />
                      <Box sx={{ height: 16, width: '40%', bgcolor: '#f0f0f0', borderRadius: 1 }} />
                    </Box>
                  </ListItem>
                ))
              ) : (
                recentInvoices.map((invoice, index) => (
                  <ListItem
                    key={index}
                    divider={index < recentInvoices.length - 1}
                    secondaryAction={
                      <IconButton edge="end" onClick={() => navigate(`/vendeur/factures/${invoice.id}`)}>
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    }
                  >
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="body1" fontWeight="medium">
                            {invoice.id}
                          </Typography>
                          <Chip
                            label={invoice.status}
                            size="small"
                            sx={{
                              backgroundColor: getStatusColor(invoice.status) + '20',
                              color: getStatusColor(invoice.status),
                              fontWeight: 'medium',
                              fontSize: '0.75rem'
                            }}
                          />
                        </Box>
                      }
                      secondary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                          <Typography variant="body2" color="text.secondary">
                            {invoice.client} • {invoice.date}
                          </Typography>
                          <Typography variant="body2" fontWeight="medium">
                            {invoice.amount}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                ))
              )}
            </List>
          </Card>
        </Grid>

        {/* Recent Quotes */}
        <Grid item xs={12} md={6} component={motion.div} variants={itemVariants}>
          <Card
            elevation={1}
            sx={{
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
              }
            }}>
            <CardHeader
              title="Devis récents"
              titleTypographyProps={{ variant: 'h6', fontWeight: 'bold' }}
              action={
                <Button
                  endIcon={<ArrowForwardIcon />}
                  size="small"
                  onClick={() => navigate('/vendeur/devis')}
                >
                  Voir tout
                </Button>
              }
            />
            <Divider />
            <List sx={{ p: 0 }}>
              {loading ? (
                Array.from(new Array(2)).map((_, index) => (
                  <ListItem key={index} divider>
                    <Box sx={{ width: '100%', py: 1 }}>
                      <Box sx={{ height: 20, width: '60%', bgcolor: '#f0f0f0', borderRadius: 1, mb: 1 }} />
                      <Box sx={{ height: 16, width: '40%', bgcolor: '#f0f0f0', borderRadius: 1 }} />
                    </Box>
                  </ListItem>
                ))
              ) : (
                recentQuotes.map((quote, index) => (
                  <ListItem
                    key={index}
                    divider={index < recentQuotes.length - 1}
                    secondaryAction={
                      <IconButton edge="end" onClick={() => navigate(`/vendeur/devis/${quote.id}`)}>
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    }
                  >
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="body1" fontWeight="medium">
                            {quote.id}
                          </Typography>
                          <Chip
                            label={quote.status}
                            size="small"
                            sx={{
                              backgroundColor: getStatusColor(quote.status) + '20',
                              color: getStatusColor(quote.status),
                              fontWeight: 'medium',
                              fontSize: '0.75rem'
                            }}
                          />
                        </Box>
                      }
                      secondary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                          <Typography variant="body2" color="text.secondary">
                            {quote.client} • {quote.date}
                          </Typography>
                          <Typography variant="body2" fontWeight="medium">
                            {quote.amount}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                ))
              )}
            </List>
          </Card>
        </Grid>

        {/* Recent Clients */}
        <Grid item xs={12} md={6} component={motion.div} variants={itemVariants}>
          <Card
            elevation={1}
            sx={{
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
              }
            }}>
            <CardHeader
              title="Clients récents"
              titleTypographyProps={{ variant: 'h6', fontWeight: 'bold' }}
              action={
                <Button
                  endIcon={<ArrowForwardIcon />}
                  size="small"
                  onClick={() => navigate('/vendeur/clients')}
                >
                  Voir tout
                </Button>
              }
            />
            <Divider />
            <List sx={{ p: 0 }}>
              {loading ? (
                Array.from(new Array(3)).map((_, index) => (
                  <ListItem key={index} divider>
                    <Box sx={{ width: '100%', py: 1 }}>
                      <Box sx={{ height: 20, width: '60%', bgcolor: '#f0f0f0', borderRadius: 1, mb: 1 }} />
                      <Box sx={{ height: 16, width: '40%', bgcolor: '#f0f0f0', borderRadius: 1 }} />
                    </Box>
                  </ListItem>
                ))
              ) : (
                recentClients.map((client, index) => (
                  <ListItem
                    key={index}
                    divider={index < recentClients.length - 1}
                    secondaryAction={
                      <IconButton edge="end" onClick={() => navigate(`/vendeur/clients/${client.id}`)}>
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    }
                  >
                    <ListItemText
                      primary={
                        <Typography variant="body1" fontWeight="medium">
                          {client.name}
                        </Typography>
                      }
                      secondary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                          <Typography variant="body2" color="text.secondary">
                            {client.email}
                          </Typography>
                          <Typography variant="body2" fontWeight="medium">
                            {client.invoices} factures
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                ))
              )}
            </List>
          </Card>
        </Grid>

        {/* Payment Statistics */}
        <Grid item xs={12} md={6} component={motion.div} variants={itemVariants}>
          <Card
            elevation={1}
            sx={{
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
              }
            }}>
            <CardHeader
              title="Statistiques de paiement"
              titleTypographyProps={{ variant: 'h6', fontWeight: 'bold' }}
            />
            <Divider />
            <CardContent>
              <Grid container spacing={3}>
                <Grid item xs={12} md={4}>
                  <Typography variant="subtitle2" gutterBottom>
                    Factures payées
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <Typography variant="h5" fontWeight="bold" sx={{ mr: 1 }}>
                      65%
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      (15/24)
                    </Typography>
                  </Box>
                  {loading ? (
                    <Box sx={{ height: 8, width: '100%', bgcolor: '#f0f0f0', borderRadius: 4 }} />
                  ) : (
                    <LinearProgress
                      variant="determinate"
                      value={65}
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: theme.palette.success.light,
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: theme.palette.success.main,
                          borderRadius: 4,
                        }
                      }}
                    />
                  )}
                </Grid>

                <Grid item xs={12} md={4}>
                  <Typography variant="subtitle2" gutterBottom>
                    Factures en attente
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <Typography variant="h5" fontWeight="bold" sx={{ mr: 1 }}>
                      25%
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      (6/24)
                    </Typography>
                  </Box>
                  {loading ? (
                    <Box sx={{ height: 8, width: '100%', bgcolor: '#f0f0f0', borderRadius: 4 }} />
                  ) : (
                    <LinearProgress
                      variant="determinate"
                      value={25}
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: theme.palette.warning.light,
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: theme.palette.warning.main,
                          borderRadius: 4,
                        }
                      }}
                    />
                  )}
                </Grid>

                <Grid item xs={12} md={4}>
                  <Typography variant="subtitle2" gutterBottom>
                    Factures en retard
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <Typography variant="h5" fontWeight="bold" sx={{ mr: 1 }}>
                      10%
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      (3/24)
                    </Typography>
                  </Box>
                  {loading ? (
                    <Box sx={{ height: 8, width: '100%', bgcolor: '#f0f0f0', borderRadius: 4 }} />
                  ) : (
                    <LinearProgress
                      variant="determinate"
                      value={10}
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: theme.palette.error.light,
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: theme.palette.error.main,
                          borderRadius: 4,
                        }
                      }}
                    />
                  )}
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default VendeurDashboard;
