import React, { useState } from 'react';
import {
  Box,
  Button,
  Alert,
  Typography,
  Card,
  CardContent,
  Divider
} from '@mui/material';

/**
 * Composant de test pour vérifier l'affichage des erreurs d'abonnement
 * Utilisé uniquement pour les tests de développement
 */
const TestErrorDisplay = () => {
  const [currentError, setCurrentError] = useState('');

  const testErrors = [
    {
      name: 'Pas d\'abonnement',
      error: 'Vous n\'avez pas d\'abonnement actif. Veuillez contacter l\'administrateur pour activer votre compte.',
      data: {
        error: 'Vous n\'avez pas d\'abonnement actif. Veuillez contacter l\'administrateur pour activer votre compte.',
        subscriptionRequired: true,
        noSubscription: true
      }
    },
    {
      name: 'Abonnement inactif',
      error: 'Votre abonnement n\'est pas actif. Veuillez contacter l\'administrateur.',
      data: {
        error: 'Votre abonnement n\'est pas actif. Veuillez contacter l\'administrateur.',
        subscriptionRequired: true,
        subscriptionInactive: true
      }
    },
    {
      name: 'Abonnement expiré',
      error: 'Votre abonnement a expiré. Veuillez contacter l\'administrateur pour le renouveler.',
      data: {
        error: 'Votre abonnement a expiré. Veuillez contacter l\'administrateur pour le renouveler.',
        subscriptionExpired: true
      }
    },
    {
      name: 'Erreur générique',
      error: 'Email/CIN ou mot de passe incorrect',
      data: {
        error: 'Email/CIN ou mot de passe incorrect'
      }
    }
  ];

  const processError = (errorData) => {
    let errorMessage = 'Erreur lors de la connexion';

    if (errorData) {
      if (errorData.noSubscription) {
        errorMessage = 'Vous n\'avez pas d\'abonnement actif. Veuillez contacter l\'administrateur pour activer votre compte.';
      } else if (errorData.subscriptionInactive) {
        errorMessage = 'Votre abonnement n\'est pas actif. Veuillez contacter l\'administrateur.';
      } else if (errorData.subscriptionExpired) {
        errorMessage = 'Votre abonnement a expiré. Veuillez contacter l\'administrateur pour le renouveler.';
      } else if (errorData.subscriptionRequired) {
        errorMessage = errorData.error || 'Problème d\'abonnement. Veuillez contacter l\'administrateur.';
      } else {
        errorMessage = errorData.error || errorMessage;
      }
    }

    return errorMessage;
  };

  const testError = (testCase) => {
    const processedMessage = processError(testCase.data);
    setCurrentError(processedMessage);
    
    console.log('Test:', testCase.name);
    console.log('Data:', testCase.data);
    console.log('Processed message:', processedMessage);
  };

  const clearError = () => {
    setCurrentError('');
  };

  return (
    <Box sx={{ p: 3, maxWidth: 800, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>
        Test d'affichage des erreurs d'abonnement
      </Typography>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Ce composant teste l'affichage des différents types d'erreurs d'abonnement.
      </Typography>

      {currentError && (
        <Alert 
          severity="error" 
          sx={{ mb: 3 }}
          onClose={clearError}
        >
          {currentError}
        </Alert>
      )}

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Tests disponibles
          </Typography>
          
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {testErrors.map((testCase, index) => (
              <Box key={index}>
                <Button
                  variant="outlined"
                  color="error"
                  onClick={() => testError(testCase)}
                  sx={{ mb: 1 }}
                >
                  Tester: {testCase.name}
                </Button>
                
                <Typography variant="caption" display="block" color="text.secondary">
                  Message attendu: {testCase.error}
                </Typography>
                
                {index < testErrors.length - 1 && <Divider sx={{ mt: 2 }} />}
              </Box>
            ))}
          </Box>

          <Box sx={{ mt: 3 }}>
            <Button
              variant="contained"
              color="primary"
              onClick={clearError}
              disabled={!currentError}
            >
              Effacer l'erreur
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Logique de traitement des erreurs
          </Typography>
          
          <Typography variant="body2" component="pre" sx={{ 
            backgroundColor: 'grey.100', 
            p: 2, 
            borderRadius: 1,
            fontSize: '0.8rem',
            overflow: 'auto'
          }}>
{`const processError = (errorData) => {
  let errorMessage = 'Erreur lors de la connexion';

  if (errorData) {
    if (errorData.noSubscription) {
      errorMessage = 'Vous n'avez pas d'abonnement actif...';
    } else if (errorData.subscriptionInactive) {
      errorMessage = 'Votre abonnement n'est pas actif...';
    } else if (errorData.subscriptionExpired) {
      errorMessage = 'Votre abonnement a expiré...';
    } else if (errorData.subscriptionRequired) {
      errorMessage = errorData.error || 'Problème d'abonnement...';
    } else {
      errorMessage = errorData.error || errorMessage;
    }
  }

  return errorMessage;
};`}
          </Typography>
        </CardContent>
      </Card>

      <Box sx={{ mt: 3, p: 2, backgroundColor: 'info.light', borderRadius: 1 }}>
        <Typography variant="body2" color="info.contrastText">
          <strong>Note:</strong> Ce composant est uniquement pour les tests de développement. 
          Il simule les différents types d'erreurs que peut retourner le backend lors de la connexion 
          d'un responsable avec des problèmes d'abonnement.
        </Typography>
      </Box>
    </Box>
  );
};

export default TestErrorDisplay;
