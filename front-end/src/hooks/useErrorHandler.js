import { useState, useCallback } from 'react';

/**
 * Hook personnalisé pour la gestion centralisée des erreurs
 * Permet d'afficher les erreurs dans l'interface utilisateur au lieu de la console
 */
const useErrorHandler = () => {
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  /**
   * Traite une erreur et la formate pour l'affichage
   * @param {Error|Object} err - L'erreur à traiter
   * @returns {string} - Message d'erreur formaté
   */
  const processError = useCallback((err) => {
    console.error('Error caught by useErrorHandler:', err);

    if (err?.noSubscription) {
      return 'Vous n\'avez pas d\'abonnement actif. Veuillez contacter l\'administrateur pour activer votre compte.';
    }
    if (err?.subscriptionInactive) {
      return 'Votre abonnement n\'est pas actif. Veuillez contacter l\'administrateur.';
    }
    if (err?.subscriptionExpired) {
      return 'Votre abonnement a expiré. Veuillez contacter l\'administrateur pour le renouveler.';
    }

    if (err?.code === 'NETWORK_ERROR' || (err?.message && err.message.includes && err.message.includes('Network Error'))) {
      return 'Erreur de connexion au serveur. Veuillez vérifier votre connexion internet et réessayer.';
    }

    if (err?.response?.status) {
      const status = err.response.status;
      const data = err.response.data;

      switch (status) {
        case 400:
          return data?.error || data?.message || 'Données invalides. Veuillez vérifier les informations saisies.';
        case 401:
          return 'Session expirée. Veuillez vous reconnecter.';
        case 403:
          return data?.error || data?.message || 'Accès non autorisé.';
        case 404:
          return data?.error || data?.message || 'Ressource non trouvée.';
        case 409:
          return data?.error || data?.message || 'Conflit de données. Cette ressource existe déjà.';
        case 422:
          return data?.error || data?.message || 'Données de validation incorrectes.';
        case 500:
          return 'Erreur interne du serveur. Veuillez réessayer plus tard.';
        case 502:
          return 'Serveur temporairement indisponible. Veuillez réessayer.';
        case 503:
          return 'Service temporairement indisponible. Veuillez réessayer plus tard.';
        default:
          return data?.error || data?.message || `Erreur ${status}. Veuillez réessayer.`;
      }
    }

    if (err?.message) {
      return err.message;
    }

    if (err?.error) {
      return err.error;
    }

    if (typeof err === 'string') {
      return err;
    }

    return 'Une erreur inattendue s\'est produite. Veuillez réessayer.';
  }, []);

  /**
   * Gère une erreur et l'affiche
   * @param {Error|Object} err - L'erreur à gérer
   */
  const handleError = useCallback((err) => {
    const errorMessage = processError(err);
    setError(errorMessage);
    setIsLoading(false);
  }, [processError]);

  /**
   * Efface l'erreur actuelle
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Exécute une fonction async et gère automatiquement les erreurs
   * @param {Function} asyncFn - Fonction asynchrone à exécuter
   * @param {Object} options - Options de configuration
   * @returns {Promise} - Résultat de la fonction ou undefined en cas d'erreur
   */
  const executeWithErrorHandling = useCallback(async (asyncFn, options = {}) => {
    const { 
      showLoading = true, 
      clearPreviousError = true,
      customErrorMessage = null 
    } = options;

    try {
      if (clearPreviousError) {
        setError(null);
      }
      
      if (showLoading) {
        setIsLoading(true);
      }

      const result = await asyncFn();
      
      if (showLoading) {
        setIsLoading(false);
      }

      return result;
    } catch (err) {
      if (customErrorMessage) {
        setError(customErrorMessage);
      } else {
        handleError(err);
      }
      
      if (showLoading) {
        setIsLoading(false);
      }
      
      return undefined;
    }
  }, [handleError]);

  /**
   * Wrapper pour les appels API avec gestion d'erreurs automatique
   * @param {Function} apiCall - Appel API à exécuter
   * @param {Object} options - Options de configuration
   * @returns {Promise} - Résultat de l'API ou undefined en cas d'erreur
   */
  const apiCall = useCallback(async (apiCall, options = {}) => {
    return executeWithErrorHandling(apiCall, {
      showLoading: true,
      clearPreviousError: true,
      ...options
    });
  }, [executeWithErrorHandling]);

  return {
    error,
    isLoading,
    handleError,
    clearError,
    executeWithErrorHandling,
    apiCall,
    processError
  };
};

export default useErrorHandler;
