import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      console.error('Network error detected:', error.message);
    }
    return Promise.reject(error);
  }
);

export const getParametresData = async () => {
  try {
    const response = await api.get('/parametres');
    if (response.data && response.data.message === 'Aucune donnée de paramètres trouvée') {
      return { data: null };
    }
    return { data: response.data };
  } catch (error) {
    console.error('Erreur lors de la récupération des données de paramètres:', error.response || error);
    return {
      data: {
        defaultCurrency: 'TND',
        defaultTaxRate: 20,
        emailSignature: 'Cordialement,\nL\'équipe de Mon Entreprise',
        invoicePrefix: 'FACT-',
        quotePrefix: 'DEV-',
        paymentDelay: 30,
        notifications: true,
        rappelsPaiement: true,
        theme: 'light'
      }
    };
  }
};

export const updateParametresData = async (parametres, logoFile) => {
  try {
    console.log('Updating parametres with data:', parametres, 'and logoFile:', logoFile);

    const parametresData = {
      logo: parametres.logo || '',
      defaultCurrency: 'TND',
      defaultTaxRate: parametres.defaultTaxRate || 20,

      emailSignature: parametres.emailSignature || '',

      invoicePrefix: parametres.invoicePrefix || 'FACT-',
      quotePrefix: parametres.quotePrefix || 'DEV-',
      paymentDelay: parametres.paymentDelay || 30,

      notifications: parametres.notifications ? 'true' : 'false',
      rappelsPaiement: parametres.rappelsPaiement ? 'true' : 'false',
      theme: parametres.theme || 'light',
    };

    const formData = new FormData();
    Object.keys(parametresData).forEach((key) => {
      formData.append(key, parametresData[key]);
    });

    if (logoFile) {
      formData.append('logo', logoFile);
    }

    try {
      const response = await api.post('/parametres', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      return response.data;
    } catch (networkError) {
      console.error('Network error during parametres update:', networkError);

      if (!networkError.response) {
        if (networkError.code === 'NETWORK_ERROR' || networkError.message.includes('Network Error')) {
          throw new Error('Erreur de connexion au serveur. Vérifiez que le serveur est démarré.');
        } else {
          throw new Error(`Erreur réseau: ${networkError.message}`);
        }
      } else if (networkError.response.status === 401) {
        throw new Error('Session expirée. Veuillez vous reconnecter.');
      } else if (networkError.response.status === 403) {
        throw new Error('Accès refusé. Vous n\'avez pas les droits nécessaires.');
      } else if (networkError.response.data?.error) {
        throw new Error(networkError.response.data.error);
      } else {
        throw new Error('Erreur lors de la mise à jour des paramètres');
      }
    }
  } catch (error) {
    console.error('Erreur lors de la mise à jour des données de paramètres:', error.response || error);
    throw error; // Re-throw the error so it can be caught by the calling component
  }
};

export const changePassword = async (currentPassword, newPassword) => {
  try {
    const response = await api.put('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  } catch (error) {
    console.error('Erreur lors du changement de mot de passe:', error.response || error);
    throw error.response?.data || new Error('Erreur lors du changement de mot de passe');
  }
};

export const deleteAccount = async () => {
  try {
    const response = await api.delete('/auth/delete-account');
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la suppression du compte:', error.response || error);
    throw error.response?.data || new Error('Erreur lors de la suppression du compte');
  }
};