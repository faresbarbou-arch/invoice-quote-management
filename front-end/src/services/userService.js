import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const getAuthToken = () => {
  return localStorage.getItem('token');
};

const axiosWithAuth = () => {
  const token = getAuthToken();
  return axios.create({
    baseURL: API_URL,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : '',
    },
  });
};

export const getAllUsers = async () => {
  try {
    const response = await axiosWithAuth().get('/user/users');
    return response.data;
  } catch (error) {
    console.error('Error fetching users:', error);
    throw error;
  }
};

export const getUsersByRole = async (role) => {
  try {
    if (role === 'RESPONSABLE' && !localStorage.getItem('token')) {
      return await getPublicEntreprises();
    }

    const allUsers = await getAllUsers();
    const filteredUsers = allUsers.filter(user => user.role === role);

    if (role === 'RESPONSABLE' || role === 'VENDEUR') {
      try {
        const factureResponse = await axiosWithAuth().get('/factures');
        const devisResponse = await axiosWithAuth().get('/devis');

        const factures = factureResponse.data || [];
        const devis = devisResponse.data || [];

        return filteredUsers.map(user => {
          const userId = user._id;

          const userFactures = factures.filter(facture => {
            if (role === 'RESPONSABLE') {
              return facture.responsableId === userId ||
                     (facture.vendeurId && user.vendeurs && user.vendeurs.includes(facture.vendeurId));
            } else {
              return facture.vendeurId === userId;
            }
          });

          const userDevis = devis.filter(devis => {
            if (role === 'RESPONSABLE') {
              return devis.responsableId === userId ||
                     (devis.vendeurId && user.vendeurs && user.vendeurs.includes(devis.vendeurId));
            } else {
              return devis.vendeurId === userId;
            }
          });

          return {
            ...user,
            factures: userFactures.length,
            devis: userDevis.length
          };
        });
      } catch (error) {
        console.error('Error fetching factures and devis:', error);
        return filteredUsers;
      }
    }

    return filteredUsers;
  } catch (error) {
    console.error(`Error fetching ${role} users:`, error);

    if (role === 'RESPONSABLE' && error.response && error.response.status === 401) {
      try {
        return await getPublicEntreprises();
      } catch (publicError) {
        console.error('Error fetching public responsables:', publicError);
        return [];
      }
    }

    return [];
  }
};

export const getPublicEntreprises = async () => {
  try {
    console.log('Fetching public responsables for signup');
    const response = await axios.get(`${API_URL}/user/public/responsables`);
    return response.data;
  } catch (error) {
    console.error('Error fetching public responsables:', error);
    return [];
  }
};

export const getVendeursByEntreprise = async (responsableId) => {
  try {
    if (!responsableId) {
      console.error('No responsableId provided to getVendeursByEntreprise');
      return [];
    }

    console.log('Fetching vendeurs for responsable:', responsableId);

    const response = await axiosWithAuth().get('/user/users');
    const allUsers = response.data;
    console.log('All users from API:', allUsers.length);

    const allVendeurs = allUsers.filter(user => user.role === 'VENDEUR');
    console.log('All vendeurs from API:', allVendeurs.length);
    allVendeurs.forEach(v => {
      const vendeurId = v._id || v.id;
      console.log(`Vendeur ${v.nom} (${vendeurId}) has responsables:`, v.responsables);
    });

    const vendeurs = allUsers.filter(user => {
      const isVendeur = user.role === 'VENDEUR';

      if (!isVendeur) {
        return false;
      }

      const responsablesArray = Array.isArray(user.responsables) ? user.responsables : (user.responsables ? [user.responsables] : []);

      const isAssociated = responsablesArray.some(id => {
        if (!id) return false;

        const responsableIdStr = typeof responsableId === 'object' ? responsableId.toString() : responsableId;
        const idStr = typeof id === 'object' ? id.toString() : id;

        const cleanResponsableId = responsableIdStr.replace(/^new /, '');
        const cleanIdStr = idStr.replace(/^new /, '');

        console.log(`Comparing: ${idStr} with ${responsableIdStr}`);
        return idStr === responsableIdStr || cleanIdStr === cleanResponsableId;
      });

      console.log(`Vendeur ${user.nom}: isVendeur=${isVendeur}, hasResponsables=${!!user.responsables}, isAssociated=${isAssociated}`);

      return isVendeur && isAssociated;
    });

    console.log('Found vendeurs for responsable:', vendeurs.length);
    vendeurs.forEach(v => {
      const vendeurId = v._id || v.id;
      console.log(`- ${v.nom} (${vendeurId})`);
    });

    return vendeurs;
  } catch (error) {
    console.error('Error fetching vendeurs by responsable:', error);
    throw error;
  }
};

export const getUserById = async (id) => {
  try {
    const response = await axiosWithAuth().get(`/user/users/${id}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching user:', error);
    throw error;
  }
};

export const getUserByIdWithPassword = async (id) => {
  try {
    const response = await axiosWithAuth().get(`/user/users/${id}/with-password`);
    return response.data;
  } catch (error) {
    console.error('Error fetching user with password:', error);
    throw error;
  }
};

export const createUser = async (userData) => {
  try {
    const cleanedUserData = { ...userData };

    if (cleanedUserData.responsables) {
      if (Array.isArray(cleanedUserData.responsables)) {
        cleanedUserData.responsables = cleanedUserData.responsables.filter(id => id);
      } else if (cleanedUserData.responsables) {
        cleanedUserData.responsables = [cleanedUserData.responsables];
      } else {
        cleanedUserData.responsables = [];
      }
    } else {
      cleanedUserData.responsables = [];
    }

    console.log('Creating user with cleaned data:', cleanedUserData);
    const response = await axiosWithAuth().post('/user/users', cleanedUserData);
    return response.data;
  } catch (error) {
    console.error('Error creating user:', error);
    if (error.response && error.response.data) {
      throw {
        ...error,
        message: error.response.data.error || error.message
      };
    }
    throw error;
  }
};

export const updateUser = async (id, userData) => {
  try {
    const cleanedUserData = { ...userData };

    if (cleanedUserData.responsables) {
      if (Array.isArray(cleanedUserData.responsables)) {
        cleanedUserData.responsables = cleanedUserData.responsables.filter(id => id);
      } else if (cleanedUserData.responsables) {
        cleanedUserData.responsables = [cleanedUserData.responsables];
      } else {
        cleanedUserData.responsables = [];
      }
    } else {
      cleanedUserData.responsables = [];
    }

    console.log(`Updating user ${id} with cleaned data:`, cleanedUserData);
    const response = await axiosWithAuth().put(`/user/users/${id}`, cleanedUserData);
    return response.data;
  } catch (error) {
    console.error('Error updating user:', error);
    if (error.response && error.response.data) {
      throw {
        ...error,
        message: error.response.data.error || error.message
      };
    }
    throw error;
  }
};

export const deleteUser = async (id) => {
  try {
    await axiosWithAuth().delete(`/user/users/${id}`);
    return true;
  } catch (error) {
    console.error('Error deleting user:', error);
    throw error;
  }
};

export const uploadProfileImage = async (id, formData) => {
  try {
    const response = await axiosWithAuth().post(`/profile/upload/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error uploading profile image:', error);
    throw error;
  }
};

export default {
  getAllUsers,
  getUsersByRole,
  getVendeursByEntreprise,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  uploadProfileImage
};
