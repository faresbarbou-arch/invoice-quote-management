import api from './api';

const produitService = {
  getProduits: async (filters = {}) => {
    try {
      const response = await api.get('/produit/prods', { params: filters });
      console.log('Products fetched from API:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching products:', error);

      const errorMessage = error.response?.data?.message ||
                          error.response?.data?.error ||
                          'Erreur lors de la récupération des produits';

      throw {
        ...error,
        message: errorMessage,
        userMessage: errorMessage
      };
    }
  },

  getAllProduits: async () => {
    return produitService.getProduits();
  },

  getProduitById: async (id) => {
    try {
      const response = await api.get(`/produit/prods/${id}`);
      return response.data;
    } catch (error) {
      const errorMessage = error.response?.data?.message ||
                          error.response?.data?.error ||
                          `Erreur lors de la récupération du produit ${id}`;

      throw {
        ...error,
        message: errorMessage,
        userMessage: errorMessage
      };
    }
  },

  createProduit: async (produitData) => {
    try {
      let formData;
      if (produitData.image instanceof File) {
        formData = new FormData();

        Object.keys(produitData).forEach(key => {
          if (key === 'image') {
            formData.append('image', produitData.image);
          } else if (key === 'variants' || key === 'prixVolume') {
            if (produitData[key] && produitData[key].length > 0) {
              formData.append(key, JSON.stringify(produitData[key]));
            }
          } else {
            formData.append(key, produitData[key]);
          }
        });

        const response = await api.post('/produit/prods', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        return response.data;
      } else {
        const response = await api.post('/produit/prods', produitData);
        return response.data;
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message ||
                          error.response?.data?.error ||
                          'Erreur lors de la création du produit';

      throw {
        ...error,
        message: errorMessage,
        userMessage: errorMessage
      };
    }
  },

  updateProduit: async (id, produitData) => {
    try {
      let formData;
      if (produitData.image instanceof File) {
        formData = new FormData();

        Object.keys(produitData).forEach(key => {
          if (key === 'image') {
            formData.append('image', produitData.image);
          } else if (key === 'variants' || key === 'prixVolume') {
            if (produitData[key] && produitData[key].length > 0) {
              formData.append(key, JSON.stringify(produitData[key]));
            }
          } else {
            formData.append(key, produitData[key]);
          }
        });

        const response = await api.put(`/produit/prods/${id}`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        return response.data;
      } else {
        const response = await api.put(`/produit/prods/${id}`, produitData);
        return response.data;
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message ||
                          error.response?.data?.error ||
                          'Erreur lors de la mise à jour du produit';

      throw {
        ...error,
        message: errorMessage,
        userMessage: errorMessage
      };
    }
  },

  deleteProduit: async (id) => {
    try {
      const response = await api.delete(`/produit/prods/${id}`);
      return response.data;
    } catch (error) {
      const errorMessage = error.response?.data?.message ||
                          error.response?.data?.error ||
                          'Erreur lors de la suppression du produit';

      throw {
        ...error,
        message: errorMessage,
        userMessage: errorMessage
      };
    }
  },

  getCategories: async () => {
    try {
      const response = await api.get('/produit/categories');
      return response.data;
    } catch (error) {
      const errorMessage = error.response?.data?.message ||
                          error.response?.data?.error ||
                          'Erreur lors de la récupération des catégories';

      throw {
        ...error,
        message: errorMessage,
        userMessage: errorMessage
      };
    }
  },

  getProductStats: async () => {
    try {
      const response = await api.get('/produit/stats');
      return response.data;
    } catch (error) {
      console.warn('Endpoint /produit/stats non disponible, utilisation de données fictives', error);
      return {
        topProducts: [],
        lowStockProducts: [],
        categoryCounts: []
      };
    }
  },

  getStockHistory: async (productId) => {
    try {
      const response = await api.get(`/produit/prods/${productId}/stock-history`);
      return response.data;
    } catch (error) {
      console.warn(`Endpoint /produit/prods/${productId}/stock-history non disponible, utilisation de données fictives`, error);
      return [];
    }
  },

  getBundleSuggestions: async (productId) => {
    try {
      const response = await api.get(`/produit/prods/${productId}/bundles`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  updateStock: async (productId, quantiteStock, motif = '') => {
    try {
      const response = await api.patch(`/produit/prods/${productId}/stock`, {
        quantiteStock,
        motif
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getStockHistory: async (productId, options = {}) => {
    try {
      const response = await api.get(`/produit/prods/${productId}/stock-history`, {
        params: options
      });
      return response.data;
    } catch (error) {
      console.warn(`Endpoint /produit/prods/${productId}/stock-history non disponible, utilisation de données fictives`, error);

      const fakeHistory = [];
      const now = new Date();

      for (let i = 0; i < 10; i++) {
        const isDecrease = Math.random() > 0.3;
        const quantity = Math.floor(Math.random() * 5) + 1;
        const date = new Date(now);
        date.setDate(date.getDate() - i);

        fakeHistory.push({
          _id: `fake-${i}`,
          produitId: productId,
          quantiteAvant: isDecrease ? 20 + quantity : 20 - quantity,
          quantiteApres: isDecrease ? 20 : 20 - quantity,
          difference: isDecrease ? -quantity : quantity,
          typeOperation: isDecrease ? 'VENTE' : Math.random() > 0.5 ? 'AJUSTEMENT' : 'RETOUR',
          motif: isDecrease ? 'Vente via facture' : 'Ajustement manuel',
          date: date.toISOString()
        });
      }

      return fakeHistory;
    }
  },

  exportProducts: async () => {
    try {
      const response = await api.get('/produit/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'produits.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      return true;
    } catch (error) {
      throw error;
    }
  }
};

export default produitService;