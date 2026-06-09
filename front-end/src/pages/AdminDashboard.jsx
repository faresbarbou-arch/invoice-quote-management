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
  Avatar,
  Paper,
  Tab,
  Tabs,
  IconButton,
  Menu,
  MenuItem,
  Tooltip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow
} from '@mui/material';
import ReceiptIcon from '@mui/icons-material/Receipt';
import DescriptionIcon from '@mui/icons-material/Description';
import PaymentIcon from '@mui/icons-material/Payment';
import PeopleIcon from '@mui/icons-material/People';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import BusinessIcon from '@mui/icons-material/Business';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import AddIcon from '@mui/icons-material/Add';
import FilterListIcon from '@mui/icons-material/FilterList';
import DownloadIcon from '@mui/icons-material/Download';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter';
import SettingsIcon from '@mui/icons-material/Settings';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import EditIcon from '@mui/icons-material/Edit';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { formatCurrency, formatDate } from '../utils/formatters';

const AdminDashboard = () => {
  const theme = useTheme();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [tabValue, setTabValue] = useState(0);
  const [menuAnchorEl, setMenuAnchorEl] = useState(null);
  const [timeRange, setTimeRange] = useState('month');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    utilisateurs: 8,
    entreprises: 12,
    templates: 5,
    totalRevenue: 15420,
    factures: 24,
    devis: 18,
    paidInvoices: 15,
    pendingInvoices: 6,
    overdueInvoices: 3,
    acceptedDevis: 10
  });

  // Données fictives pour la démonstration
  const recentUsers = [
    { id: 1, name: 'Jean Dupont', email: 'jean.dupont@example.com', role: 'Vendeur', dateAdded: '15/05/2023' },
    { id: 2, name: 'Marie Martin', email: 'marie.martin@example.com', role: 'Vendeur', dateAdded: '28/05/2023' },
    { id: 3, name: 'Entreprise ABC', email: 'contact@abc.com', role: 'Entreprise', dateAdded: '10/06/2023' },
    { id: 4, name: 'Société XYZ', email: 'info@xyz.com', role: 'Entreprise', dateAdded: '15/06/2023' },
  ];

  const recentTemplates = [
    { id: 1, name: 'Template Moderne', type: 'Facture', dateModified: '15/05/2023' },
    { id: 2, name: 'Template Classique', type: 'Devis', dateModified: '28/05/2023' },
    { id: 3, name: 'Template Professionnel', type: 'Facture', dateModified: '10/06/2023' },
  ];

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleMenuOpen = (event) => {
    setMenuAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setMenuAnchorEl(null);
  };

  const handleTimeRangeChange = (range) => {
    setTimeRange(range);
    handleMenuClose();
  };

  useEffect(() => {
    // Simulate data loading
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  // Using the imported formatCurrency function from formatters.js

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'payée':
      case 'accepté':
        return theme.palette.success.main;
      case 'en attente':
        return theme.palette.warning.main;
      case 'en retard':
        return theme.palette.error.main;
      default:
        return theme.palette.info.main;
    }
  };

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        when: "beforeChildren",
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { type: "spring", stiffness: 100 }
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
            Tableau de bord administrateur
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Bienvenue, {currentUser?.nom || 'Administrateur'}. Gérez vos utilisateurs, templates et paramètres système.
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Tooltip title="Période">
            <Button
              variant="outlined"
              size="small"
              onClick={handleMenuOpen}
              sx={{ mr: 1, borderRadius: 2 }}
              endIcon={<FilterListIcon />}
            >
              {timeRange === 'week' ? 'Cette semaine' :
               timeRange === 'month' ? 'Ce mois' :
               timeRange === 'quarter' ? 'Ce trimestre' : 'Cette année'}
            </Button>
          </Tooltip>
          <Menu
            anchorEl={menuAnchorEl}
            open={Boolean(menuAnchorEl)}
            onClose={handleMenuClose}
          >
            <MenuItem onClick={() => handleTimeRangeChange('week')}>Cette semaine</MenuItem>
            <MenuItem onClick={() => handleTimeRangeChange('month')}>Ce mois</MenuItem>
            <MenuItem onClick={() => handleTimeRangeChange('quarter')}>Ce trimestre</MenuItem>
            <MenuItem onClick={() => handleTimeRangeChange('year')}>Cette année</MenuItem>
          </Menu>

          <Tooltip title="Exporter les données">
            <IconButton size="small" sx={{ mr: 1 }}>
              <DownloadIcon />
            </IconButton>
          </Tooltip>

          <Tooltip title="Ajouter un utilisateur">
            <Button
              variant="contained"
              size="small"
              startIcon={<PersonAddIcon />}
              onClick={() => navigate('/admin/utilisateurs/new')}
              sx={{ borderRadius: 2 }}
            >
              Nouvel utilisateur
            </Button>
          </Tooltip>
        </Box>
      </Box>

      {/* Company Profile Card */}
      {currentUser?.nomEntreprise && (
        <Paper
          component={motion.div}
          variants={itemVariants}
          elevation={0}
          sx={{
            p: 2,
            mb: 3,
            borderRadius: 2,
            border: `1px solid ${theme.palette.divider}`,
            transition: 'all 0.3s ease',
            '&:hover': {
              boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
              borderColor: theme.palette.primary.light
            }
          }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Avatar
              sx={{
                width: 60,
                height: 60,
                bgcolor: theme.palette.primary.main,
                mr: 2
              }}
            >
              <BusinessIcon fontSize="large" />
            </Avatar>
            <Box>
              <Typography variant="h6" fontWeight="bold">{currentUser.nomEntreprise}</Typography>
              <Typography variant="body2" color="text.secondary">{currentUser.adresseEntreprise}</Typography>
              {currentUser.numeroFiscal && (
                <Typography variant="caption" color="text.secondary">N° Fiscal: {currentUser.numeroFiscal}</Typography>
              )}
            </Box>
            <Button
              variant="outlined"
              size="small"
              sx={{ ml: 'auto', borderRadius: 2 }}
              onClick={() => navigate('/admin/entreprise')}
            >
              Gérer le profil
            </Button>
          </Box>
        </Paper>
      )}

      <Tabs
        component={motion.div}
        variants={itemVariants}
        value={tabValue}
        onChange={handleTabChange}
        sx={{
          mb: 3,
          '& .MuiTab-root': {
            minWidth: 100,
            fontWeight: 500,
            position: 'relative',
            overflow: 'hidden',
            transition: 'all 0.3s ease',
            '&::after': {
              content: '""',
              position: 'absolute',
              bottom: 0,
              left: '50%',
              width: '0%',
              height: '3px',
              backgroundColor: theme.palette.primary.main,
              transition: 'all 0.3s ease',
              transform: 'translateX(-50%)',
              opacity: 0,
              borderRadius: '3px 3px 0 0'
            },
            '&:hover::after': {
              width: '50%',
              opacity: 0.5
            }
          },
          '& .Mui-selected': {
            fontWeight: 600,
            '&::after': {
              width: '70%',
              opacity: 1
            }
          }
        }}
      >
        <Tab label="Aperçu" />
        <Tab label="Utilisateurs" />
        <Tab label="Templates" />
        <Tab label="Paramètres" />
      </Tabs>

      <Grid
        component={motion.div}
        variants={itemVariants}
        container
        spacing={3}
      >
        {/* Statistiques */}
        <Grid item xs={12} md={3}>
          <Card
            component={motion.div}
            variants={itemVariants}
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
                Utilisateurs (Vendeurs)
              </Typography>
              {loading ? (
                <Box sx={{ height: 40, width: '60%', bgcolor: '#f0f0f0', borderRadius: 1, mb: 1, mt: 1 }} />
              ) : (
                <Typography
                  component={motion.h4}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 100, delay: 0.2 }}
                  variant="h4"
                  fontWeight="bold"
                >
                  {stats.utilisateurs}
                </Typography>
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                <TrendingUpIcon color="success" fontSize="small" sx={{ mr: 0.5 }} />
                <Typography variant="caption" color="success.main" fontWeight="medium">
                  +2 ce mois
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card
            component={motion.div}
            variants={itemVariants}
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
                Entreprises (Clients)
              </Typography>
              {loading ? (
                <Box sx={{ height: 40, width: '60%', bgcolor: '#f0f0f0', borderRadius: 1, mb: 1, mt: 1 }} />
              ) : (
                <Typography
                  component={motion.h4}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 100, delay: 0.3 }}
                  variant="h4"
                  fontWeight="bold"
                >
                  {stats.entreprises}
                </Typography>
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                <TrendingUpIcon color="success" fontSize="small" sx={{ mr: 0.5 }} />
                <Typography variant="caption" color="success.main" fontWeight="medium">
                  +3 ce mois
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card
            component={motion.div}
            variants={itemVariants}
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
                Templates
              </Typography>
              {loading ? (
                <Box sx={{ height: 40, width: '60%', bgcolor: '#f0f0f0', borderRadius: 1, mb: 1, mt: 1 }} />
              ) : (
                <Typography
                  component={motion.h4}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 100, delay: 0.4 }}
                  variant="h4"
                  fontWeight="bold"
                >
                  {stats.templates}
                </Typography>
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                <TrendingUpIcon color="success" fontSize="small" sx={{ mr: 0.5 }} />
                <Typography variant="caption" color="success.main" fontWeight="medium">
                  +1 nouveau
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={3}>
          <Card
            component={motion.div}
            variants={itemVariants}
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
                <TrendingDownIcon color="error" fontSize="small" sx={{ mr: 0.5 }} />
                <Typography variant="caption" color="error.main" fontWeight="medium">
                  -3% ce mois
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Utilisateurs récents */}
        <Grid item xs={12} md={8}>
          <Card
            component={motion.div}
            variants={itemVariants}
            elevation={1}
            sx={{
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: '0 8px 20px rgba(0,0,0,0.08)'
              }
            }}>
            <CardHeader
              title="Utilisateurs récents"
              titleTypographyProps={{ variant: 'h6', fontWeight: 'bold' }}
              action={
                <Button
                  variant="text"
                  size="small"
                  sx={{ fontWeight: 'medium' }}
                  onClick={() => navigate('/admin/utilisateurs')}
                >
                  Voir tout
                </Button>
              }
            />
            <Divider />
            <TableContainer>
              <Table sx={{ minWidth: 650 }} size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Nom</TableCell>
                    <TableCell>Rôle</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Date d'ajout</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    [...Array(4)].map((_, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Box sx={{ height: 16, width: '80%', bgcolor: '#f0f0f0', borderRadius: 1 }} />
                        </TableCell>
                        <TableCell>
                          <Box sx={{ height: 16, width: '60%', bgcolor: '#f0f0f0', borderRadius: 1 }} />
                        </TableCell>
                        <TableCell>
                          <Box sx={{ height: 16, width: '90%', bgcolor: '#f0f0f0', borderRadius: 1 }} />
                        </TableCell>
                        <TableCell>
                          <Box sx={{ height: 16, width: '50%', bgcolor: '#f0f0f0', borderRadius: 1 }} />
                        </TableCell>
                        <TableCell align="right">
                          <Box sx={{ height: 16, width: '40%', bgcolor: '#f0f0f0', borderRadius: 1, ml: 'auto' }} />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    recentUsers.map((user) => (
                      <TableRow
                        key={user.id}
                        sx={{ '&:hover': { backgroundColor: theme.palette.action.hover } }}
                      >
                        <TableCell>{user.name}</TableCell>
                        <TableCell>
                          <Chip
                            label={user.role}
                            size="small"
                            color={user.role === 'Vendeur' ? 'primary' : 'secondary'}
                            sx={{ fontWeight: 'medium', fontSize: '0.75rem' }}
                          />
                        </TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{user.dateAdded}</TableCell>
                        <TableCell align="right">
                          <IconButton size="small" onClick={() => navigate(`/admin/utilisateurs/${user.id}`)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>

        {/* Templates récents */}
        <Grid item xs={12} md={4}>
          <Card
            component={motion.div}
            variants={itemVariants}
            elevation={1}
            sx={{
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: '0 8px 20px rgba(0,0,0,0.08)'
              }
            }}>
            <CardHeader
              title="Templates récents"
              titleTypographyProps={{ variant: 'h6', fontWeight: 'bold' }}
              action={
                <Button
                  variant="text"
                  size="small"
                  sx={{ fontWeight: 'medium' }}
                  onClick={() => navigate('/admin/templates')}
                >
                  Voir tout
                </Button>
              }
            />
            <Divider />
            <List sx={{ p: 0 }}>
              {loading ? (
                [...Array(3)].map((_, index) => (
                  <ListItem key={index} sx={{ py: 1.5, px: 2 }}>
                    <Box sx={{ display: 'flex', width: '100%', alignItems: 'center' }}>
                      <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: '#f0f0f0', mr: 2 }} />
                      <Box sx={{ flex: 1 }}>
                        <Box sx={{ height: 16, width: '40%', bgcolor: '#f0f0f0', borderRadius: 1, mb: 1 }} />
                        <Box sx={{ height: 12, width: '60%', bgcolor: '#f5f5f5', borderRadius: 1 }} />
                      </Box>
                      <Box sx={{ height: 20, width: 80, bgcolor: '#f0f0f0', borderRadius: 1 }} />
                    </Box>
                  </ListItem>
                ))
              ) : (
                recentTemplates.map((template, index) => (
                <React.Fragment key={template.id}>
                  <ListItem
                    sx={{
                      py: 1.5,
                      px: 2,
                      '&:hover': {
                        backgroundColor: theme.palette.action.hover
                      }
                    }}
                    secondaryAction={
                      <IconButton size="small" onClick={() => navigate(`/admin/templates/${template.id}`)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    }
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <InsertDriveFileIcon color="primary" />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Typography variant="body2" fontWeight="medium">
                          {template.name}
                        </Typography>
                      }
                      secondary={
                        <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
                          <Chip
                            label={template.type}
                            size="small"
                            color={template.type === 'Facture' ? 'primary' : 'secondary'}
                            sx={{ height: 20, fontSize: '0.7rem', mr: 1 }}
                          />
                          <Typography variant="caption" color="text.secondary">
                            {template.dateModified}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                  {index < recentTemplates.length - 1 && <Divider component="li" />}
                </React.Fragment>
              )))}
            </List>
          </Card>
        </Grid>

        {/* Statistiques système */}
        <Grid item xs={12}>
          <Card
            component={motion.div}
            variants={itemVariants}
            elevation={1}
            sx={{
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: '0 8px 20px rgba(0,0,0,0.08)'
              }
            }}>
            <CardHeader
              title="Statistiques système"
              titleTypographyProps={{ variant: 'h6', fontWeight: 'bold' }}
            />
            <Divider />
            <CardContent>
              <Grid container spacing={3}>
                <Grid item xs={12} md={4}>
                  <Typography variant="subtitle2" gutterBottom>
                    Total des factures
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <Typography variant="h5" fontWeight="bold" sx={{ mr: 1 }}>
                      {stats.factures}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      documents
                    </Typography>
                  </Box>
                  {loading ? (
                    <Box sx={{ height: 8, width: '100%', bgcolor: '#f0f0f0', borderRadius: 4 }} />
                  ) : (
                    <LinearProgress
                      variant="determinate"
                      value={(stats.factures / 30) * 100}
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: theme.palette.primary.light,
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: theme.palette.primary.main,
                          transition: 'transform 1.5s ease-in-out',
                          animation: 'progress 1.5s ease-in-out'
                        },
                        '@keyframes progress': {
                          '0%': {
                            transform: 'translateX(-100%)'
                          },
                          '100%': {
                            transform: 'translateX(0)'
                          }
                        }
                      }}
                    />
                  )}
                </Grid>

                <Grid item xs={12} md={4}>
                  <Typography variant="subtitle2" gutterBottom>
                    Total des devis
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <Typography variant="h5" fontWeight="bold" sx={{ mr: 1 }}>
                      {stats.devis}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      documents
                    </Typography>
                  </Box>
                  {loading ? (
                    <Box sx={{ height: 8, width: '100%', bgcolor: '#f0f0f0', borderRadius: 4 }} />
                  ) : (
                    <LinearProgress
                      variant="determinate"
                      value={(stats.devis / 25) * 100}
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: theme.palette.secondary.light,
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: theme.palette.secondary.main,
                          transition: 'transform 1.5s ease-in-out',
                          animation: 'progress 1.5s ease-in-out'
                        }
                      }}
                    />
                  )}
                </Grid>

                <Grid item xs={12} md={4}>
                  <Typography variant="subtitle2" gutterBottom>
                    Chiffre d'affaires total
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <Typography variant="h5" fontWeight="bold" sx={{ mr: 1 }}>
                      {formatCurrency(stats.totalRevenue)}
                    </Typography>
                  </Box>
                  {loading ? (
                    <Box sx={{ height: 8, width: '100%', bgcolor: '#f0f0f0', borderRadius: 4 }} />
                  ) : (
                    <LinearProgress
                      variant="determinate"
                      value={(stats.totalRevenue / 20000) * 100}
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: theme.palette.success.light,
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: theme.palette.success.main,
                          transition: 'transform 1.5s ease-in-out',
                          animation: 'progress 1.5s ease-in-out'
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

export default AdminDashboard;
