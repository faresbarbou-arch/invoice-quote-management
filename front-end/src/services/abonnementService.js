import api from './api';

const abonnementService = {
  getAbonnements: async () => {
    try {
      const response = await api.get('/abonnements');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Erreur lors de la récupération des abonnements');
    }
  },

  getAbonnementById: async (id) => {
    try {
      const response = await api.get(`/abonnements/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || `Erreur lors de la récupération de l'abonnement ${id}`);
    }
  },

  createAbonnement: async (abonnementData) => {
    try {
      const response = await api.post('/abonnements', abonnementData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Erreur lors de la création de l\'abonnement');
    }
  },

  updateAbonnement: async (id, abonnementData) => {
    try {
      const response = await api.put(`/abonnements/${id}`, abonnementData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || `Erreur lors de la mise à jour de l'abonnement ${id}`);
    }
  },

  deleteAbonnement: async (id) => {
    try {
      const response = await api.delete(`/abonnements/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || `Erreur lors de la suppression de l'abonnement ${id}`);
    }
  },

  checkAbonnementActif: async () => {
    try {
      const response = await api.get('/abonnements/check');
      return response.data;
    } catch (error) {
      if (error.response?.status === 403) {
        return {
          actif: false,
          message: error.response.data.message,
          subscriptionRequired: error.response.data.subscriptionRequired,
          subscriptionExpired: error.response.data.subscriptionExpired
        };
      }
      throw new Error(error.response?.data?.message || 'Erreur lors de la vérification de l\'abonnement');
    }
  },

  getResponsableAbonnement: async () => {
    try {
      const response = await api.get('/abonnements/user/responsable');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Erreur lors de la récupération des détails de l\'abonnement');
    }
  },

  checkExpiration: async () => {
    try {
      const response = await api.get('/abonnements/user/check-expiration');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Erreur lors de la vérification de l\'expiration de l\'abonnement');
    }
  },

  demanderRenouvellement: async (data) => {
    try {
      const response = await api.post('/abonnements/user/renouvellement', data);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Erreur lors de la demande de renouvellement');
    }
  },

  getDemandesRenouvellement: async () => {
    try {
      const response = await api.get('/abonnements/renouvellements');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Erreur lors de la récupération des demandes de renouvellement');
    }
  },

  getDemandesRenouvellementCount: async () => {
    try {
      const response = await api.get('/abonnements/renouvellements/count');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Erreur lors du comptage des demandes de renouvellement');
    }
  },

  marquerDemandeCommeVue: async (id) => {
    try {
      const response = await api.put(`/abonnements/renouvellements/${id}/vu`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Erreur lors du marquage de la demande comme vue');
    }
  },

  traiterDemandeRenouvellement: async (id, data) => {
    try {
      const response = await api.put(`/abonnements/renouvellements/${id}/traiter`, data);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Erreur lors du traitement de la demande de renouvellement');
    }
  }
};

export default abonnementService;
