import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Box, Typography, TextField, Button, Avatar, Paper } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';

const EditProfilePage = () => {
  const { currentUser, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    nom: currentUser?.nom || '',
    email: currentUser?.email || '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateProfile(formData);
      navigate('/profile');
    } catch (error) {
      console.error("Erreur lors de la mise à jour du profil:", error);
    }
  };

  return (
    <Box sx={{ p: 4 }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate(-1)}
        sx={{ mb: 3 }}
      >
        Retour
      </Button>

      <Typography variant="h4" gutterBottom sx={{ mb: 3 }}>
        Modifier mon profil
      </Typography>
      
      <Paper elevation={3} sx={{ p: 3, maxWidth: 600, margin: '0 auto' }}>
        <Box component="form" onSubmit={handleSubmit}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
            <Avatar 
              sx={{ 
                width: 100, 
                height: 100,
                bgcolor: 'primary.main',
                fontSize: '2.5rem',
                fontWeight: 'bold'
              }}
            >
              {formData.nom?.charAt(0).toUpperCase()}
            </Avatar>
          </Box>
          
          <TextField
            fullWidth
            label="Nom complet"
            name="nom"
            value={formData.nom}
            onChange={handleChange}
            margin="normal"
            required
          />
          
          <TextField
            fullWidth
            label="Email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            margin="normal"
            required
          />
          
          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
            <Button 
              variant="outlined"
              onClick={() => navigate('/profile')}
            >
              Annuler
            </Button>
            <Button 
              type="submit" 
              variant="contained"
              startIcon={<SaveIcon />}
            >
              Enregistrer
            </Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};

export default EditProfilePage;