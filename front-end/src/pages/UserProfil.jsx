import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  Avatar,
  Divider,
  Grid,
  Paper,
  CircularProgress,
  IconButton,
  Alert,
  Snackbar
} from '@mui/material';
import {
  PhotoCamera,
  Save,
  Person,
  Email,
  Phone,
  Business,
  LocationOn,
  Edit,
  Lock
} from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import { useAuth } from '../contexts/AuthContext';
import authService from '../services/authService';

// Constantes pour le style
const cardStyle = {
  marginBottom: 3,
  overflow: 'visible',
  position: 'relative'
};

const profileImageStyle = {
  width: 120,
  height: 120,
  border: '4px solid #fff',
  boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
  margin: '0 auto',
  position: 'relative',
  zIndex: 1
};

const uploadButtonStyle = {
  position: 'absolute',
  bottom: 5,
  right: 5,
  backgroundColor: 'white',
  borderRadius: '50%',
  padding: '5px',
  boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
  '&:hover': {
    backgroundColor: '#f5f5f5'
  }
};

const headerBgStyle = {
  height: 120,
  backgroundColor: 'primary.main',
  borderRadius: '16px 16px 0 0',
  position: 'relative',
  marginBottom: 60
};

const UserProfile = () => {
  const { currentUser, refreshUserProfile } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [userData, setUserData] = useState({
    nom: '',
    email: '',
    telephone: '',
    poste: '',
    adresse: ''
  });
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState('success');

  useEffect(() => {
    // Charger le profil utilisateur complet au chargement de la page
    const loadUserProfile = async () => {
      setLoading(true);
      try {
        // Si currentUser existe déjà dans le contexte, l'utiliser
        if (currentUser) {
          setUserData({
            nom: currentUser.nom || '',
            email: currentUser.email || '',
            telephone: currentUser.telephone || '',
            poste: currentUser.poste || '',
            adresse: currentUser.adresse || ''
          });
        }
        
        // Récupérer les données complètes du profil depuis le serveur
        const profileData = await authService.fetchUserProfile();
        if (profileData) {
          setUserData({
            nom: profileData.nom || '',
            email: profileData.email || '',
            telephone: profileData.telephone || '',
            poste: profileData.poste || '',
            adresse: profileData.adresse || ''
          });
        }
      } catch (error) {
        console.error('Erreur lors du chargement du profil:', error);
        showSnackbar('Erreur lors du chargement du profil utilisateur', 'error');
      } finally {
        setLoading(false);
      }
    };

    loadUserProfile();
  }, [currentUser]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUserData({
      ...userData,
      [name]: value
    });
  };

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setProfileImage(e.target.files[0]);
    }
  };

  const showSnackbar = (message, severity = 'success') => {
    setSnackbarMessage(message);
    setSnackbarSeverity(severity);
    setOpenSnackbar(true);
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      // Mise à jour des informations du profil
      // Note: cette fonctionnalité doit être implémentée côté backend
      // Simuler le succès pour le moment
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Si une image a été sélectionnée, l'envoyer
      if (profileImage) {
        // Code pour upload de l'image à implémenter
      }
      
      showSnackbar('Profil mis à jour avec succès');
      setEditing(false);
      
      // Rafraîchir les données utilisateur dans le contexte
      await refreshUserProfile();
    } catch (error) {
      console.error('Erreur lors de la mise à jour du profil:', error);
      showSnackbar('Erreur lors de la mise à jour du profil', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseSnackbar = () => {
    setOpenSnackbar(false);
  };

  return (
    <Box sx={{ maxWidth: 900, mx: 'auto', py: 3 }}>
      <Typography variant="h4" gutterBottom sx={{ mb: 3 }}>
        Mon Profil Utilisateur
      </Typography>

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {!loading && (
        <>
          <Card sx={cardStyle}>
            <Box sx={headerBgStyle}></Box>
            <Box sx={{ 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center',
              mt: -8,
              position: 'relative',
              pb: 3
            }}>
              <Avatar 
                src={profileImage ? URL.createObjectURL(profileImage) : ''}
                alt={userData.nom}
                sx={profileImageStyle}
              >
                {userData.nom && userData.nom.charAt(0).toUpperCase()}
              </Avatar>
              
              <input
                accept="image/*"
                id="profile-image-input"
                type="file"
                onChange={handleImageChange}
                style={{ display: 'none' }}
                disabled={!editing}
              />
              {editing && (
                <label htmlFor="profile-image-input">
                  <IconButton 
                    component="span" 
                    sx={uploadButtonStyle}
                    color="primary"
                  >
                    <PhotoCamera />
                  </IconButton>
                </label>
              )}
              
              <Typography variant="h5" sx={{ mt: 2, fontWeight: 'bold' }}>
                {userData.nom}
              </Typography>
              <Typography variant="body1" color="text.secondary">
                {userData.poste || 'Poste non spécifié'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {userData.email}
              </Typography>

              <Button 
                variant="outlined" 
                color="primary" 
                startIcon={editing ? <Save /> : <Edit />}
                sx={{ mt: 3 }}
                onClick={() => editing ? handleSaveProfile() : setEditing(true)}
              >
                {editing ? 'Enregistrer les modifications' : 'Modifier le profil'}
              </Button>
            </Box>
          </Card>

          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 3, fontWeight: 'bold', display: 'flex', alignItems: 'center' }}>
                    <Person sx={{ mr: 1 }} />
                    Informations personnelles
                  </Typography>

                  <Box sx={{ mb: 2 }}>
                    <TextField
                      fullWidth
                      label="Nom complet"
                      name="nom"
                      value={userData.nom}
                      onChange={handleInputChange}
                      disabled={!editing}
                      margin="normal"
                      InputProps={{
                        startAdornment: <Person color="action" sx={{ mr: 1 }} />,
                      }}
                    />
                    
                    <TextField
                      fullWidth
                      label="Email"
                      name="email"
                      value={userData.email}
                      onChange={handleInputChange}
                      disabled={!editing}
                      margin="normal"
                      InputProps={{
                        startAdornment: <Email color="action" sx={{ mr: 1 }} />,
                      }}
                    />
                    
                    <TextField
                      fullWidth
                      label="Téléphone"
                      name="telephone"
                      value={userData.telephone}
                      onChange={handleInputChange}
                      disabled={!editing}
                      margin="normal"
                      InputProps={{
                        startAdornment: <Phone color="action" sx={{ mr: 1 }} />,
                      }}
                    />
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 3, fontWeight: 'bold', display: 'flex', alignItems: 'center' }}>
                    <Business sx={{ mr: 1 }} />
                    Informations professionnelles
                  </Typography>
                  
                  <Box sx={{ mb: 2 }}>
                    <TextField
                      fullWidth
                      label="Poste"
                      name="poste"
                      value={userData.poste}
                      onChange={handleInputChange}
                      disabled={!editing}
                      margin="normal"
                      InputProps={{
                        startAdornment: <Business color="action" sx={{ mr: 1 }} />,
                      }}
                    />
                    
                    <TextField
                      fullWidth
                      label="Adresse"
                      name="adresse"
                      value={userData.adresse}
                      onChange={handleInputChange}
                      disabled={!editing}
                      margin="normal"
                      InputProps={{
                        startAdornment: <LocationOn color="action" sx={{ mr: 1 }} />,
                      }}
                    />
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1, display: 'flex', alignItems: 'center' }}>
                      <Lock sx={{ mr: 1, fontSize: 20 }} />
                      Sécurité du compte
                    </Typography>
                    
                    <Button 
                      variant="outlined" 
                      color="primary"
                      size="small"
                      sx={{ mt: 1 }}
                    >
                      Changer le mot de passe
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      )}

      <Snackbar
        open={openSnackbar}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbarSeverity} sx={{ width: '100%' }}>
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default UserProfile;