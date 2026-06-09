import api from "./api";

const profileService = {
  getProfile: async () => {
    try {
      const response = await api.get("/profile");
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || "Erreur lors de la récupération du profil");
    }
  },

  updateProfile: async (profileData) => {
    try {
      const response = await api.put("/profile", profileData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || "Erreur lors de la mise à jour du profil");
    }
  },

  uploadProfileImage: async (formData) => {
    try {
      const response = await api.post("/profile/upload-image", formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || "Erreur lors du téléchargement de l'image de profil");
    }
  },

  changePassword: async (passwordData) => {
    try {
      const response = await api.post("/profile/change-password", passwordData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || "Erreur lors du changement de mot de passe");
    }
  },

  getActivities: async () => {
    try {
      const response = await api.get("/profile/activities");
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || "Erreur lors de la récupération des activités");
    }
  },

  getPreferences: async () => {
    try {
      const response = await api.get("/profile/preferences");
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || "Erreur lors de la récupération des préférences");
    }
  },

  updatePreferences: async (preferencesData) => {
    try {
      const response = await api.put("/profile/preferences", preferencesData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || "Erreur lors de la mise à jour des préférences");
    }
  }
};

export default profileService;
