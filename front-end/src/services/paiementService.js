import api from './api';

const paiementService = {
  getPaiements: async () => {
    try {
      const response = await api.get('/paiement');
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération des paiements:', error);
      throw error.response?.data || { error: 'Erreur lors de la récupération des paiements' };
    }
  },

  getPaiementById: async (id) => {
    try {
      const response = await api.get(`/paiement/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Erreur lors de la récupération du paiement ${id}:`, error);
      throw error.response?.data || { error: `Erreur lors de la récupération du paiement ${id}` };
    }
  },

  getPaiementsByFacture: async (factureId) => {
    try {
      const response = await api.get(`/paiement/facture/${factureId}`);
      return response.data;
    } catch (error) {
      console.error(`Erreur lors de la récupération des paiements pour la facture ${factureId}:`, error);
      throw error.response?.data || { error: `Erreur lors de la récupération des paiements pour la facture ${factureId}` };
    }
  },

  createPaiement: async (paiementData) => {
    try {
      const response = await api.post('/paiement', paiementData);
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la création du paiement:', error);
      throw error.response?.data || { error: 'Erreur lors de la création du paiement' };
    }
  },

  updatePaiement: async (id, paiementData) => {
    try {
      const response = await api.put(`/paiement/${id}`, paiementData);
      return response.data;
    } catch (error) {
      console.error(`Erreur lors de la mise à jour du paiement ${id}:`, error);
      throw error.response?.data || { error: `Erreur lors de la mise à jour du paiement ${id}` };
    }
  },

  deletePaiement: async (id) => {
    try {
      const response = await api.delete(`/paiement/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Erreur lors de la suppression du paiement ${id}:`, error);
      throw error.response?.data || { error: `Erreur lors de la suppression du paiement ${id}` };
    }
  },

  payerFacture: async (factureId, paiementData) => {
    try {
      const response = await api.post(`/paiement/payer/${factureId}`, paiementData);
      return response.data;
    } catch (error) {
      console.error(`Erreur lors du paiement de la facture ${factureId}:`, error);
      throw error.response?.data || { error: `Erreur lors du paiement de la facture ${factureId}` };
    }
  },

  sendReceiptByEmail: async (paiementId) => {
    try {
      const response = await api.post(`/paiement/${paiementId}/send-receipt`);
      return response.data;
    } catch (error) {
      console.error(`Erreur lors de l'envoi du reçu de paiement ${paiementId} par email:`, error);
      throw error.response?.data || { error: `Erreur lors de l'envoi du reçu de paiement par email` };
    }
  },

  generateReceipt: async (paiementId) => {
    try {
      const response = await api.get(`/paiement/${paiementId}/receipt`, { responseType: 'blob' });
      return response.data;
    } catch (error) {
      console.error(`Erreur lors de la génération du reçu de paiement ${paiementId}:`, error);
      throw error.response?.data || { error: `Erreur lors de la génération du reçu de paiement` };
    }
  }
};

export default paiementService;
