import api from './api';

const vendeurService = {
  getAllInvoices: async () => {
    try {
      const response = await api.get('/factures');
      return response.data;
    } catch (error) {
      console.error('Error fetching all invoices:', error);
      throw error.response?.data || { error: 'Erreur lors de la récupération des factures' };
    }
  },

  getAllQuotes: async () => {
    try {
      const response = await api.get('/devis');
      return response.data;
    } catch (error) {
      console.error('Error fetching all quotes:', error);
      throw error.response?.data || { error: 'Erreur lors de la récupération des devis' };
    }
  },

  getAllClients: async () => {
    try {
      const response = await api.get('/clients');
      return response.data;
    } catch (error) {
      console.error('Error fetching all clients:', error);
      throw error.response?.data || { error: 'Erreur lors de la récupération des clients' };
    }
  },

  getAllProducts: async () => {
    try {
      const response = await api.get('/produits');
      return response.data;
    } catch (error) {
      console.error('Error fetching all products:', error);
      throw error.response?.data || { error: 'Erreur lors de la récupération des produits' };
    }
  },
};

export default vendeurService;
