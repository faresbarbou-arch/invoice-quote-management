import axios from "axios";

const API_URL = "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
    return Promise.reject(error);
  }
);

const authService = {
  verifyToken: async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        localStorage.removeItem("user");
        return false;
      }

      const response = await api.get("/auth/verify-token");
      if (response.status === 200) {
        return true;
      } else {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        return false;
      }
    } catch (error) {
      console.error("Token verification failed:", error.response?.data || error.message);
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      return false;
    }
  },

  login: async (email, motDePasse) => {
    try {
      const loginData = { email, motDePasse };

      const response = await api.post("/auth/login", loginData);
      if (response.data.token) {
        localStorage.setItem("token", response.data.token);
        localStorage.setItem("user", JSON.stringify(response.data.user));
      }
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: "Erreur de connexion" };
    }
  },

  register: async (userData) => {
    try {
      const response = await api.post("/auth/register", userData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: "Erreur d'inscription" };
    }
  },

  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  },

  getCurrentUser: () => {
    const userStr = localStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated: () => {
    return !!localStorage.getItem("token");
  },

  fetchUserProfile: async () => {
    try {
      try {
        const response = await api.get("/profile");
        console.log('Profile response:', response.data);
        return response.data;
      } catch (profileError) {
        console.log('Profile endpoint failed, falling back to auth endpoint:', profileError);
        const response = await api.get("/auth/profile");
        console.log('Auth profile response:', response.data);
        return response.data;
      }
    } catch (error) {
      throw error.response?.data || { error: "Erreur lors de la récupération du profil" };
    }
  },

  updateProfile: async (profileData) => {
    try {
      console.log('Updating profile with data:', profileData);

      const requiredFields = ['nom', 'email'];
      requiredFields.forEach(field => {
        if (!profileData[field]) {
          throw { error: `Le champ ${field} est requis` };
        }
      });

      let response;
      try {
        response = await api.put("/profile", profileData);
        console.log('Profile update successful:', response.data);
      } catch (profileError) {
        console.log('Profile endpoint failed, falling back to auth endpoint:', profileError);
        response = await api.put("/auth/profile", profileData);
        console.log('Auth profile update successful:', response.data);
      }

      console.log('Profile update response:', response.data);

      if (response.data && response.data.user) {
        localStorage.setItem("user", JSON.stringify(response.data.user));
      } else {
        const currentUser = JSON.parse(localStorage.getItem("user") || '{}');
        const updatedUser = { ...currentUser, ...profileData };
        localStorage.setItem("user", JSON.stringify(updatedUser));
      }

      return response.data;
    } catch (error) {
      console.error('Profile update error:', error);
      throw error.response?.data || error || { error: "Erreur lors de la mise à jour du profil" };
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    try {
      const response = await api.put("/auth/change-password", { currentPassword, newPassword });
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: "Erreur lors du changement de mot de passe" };
    }
  },

  uploadProfileImage: async (imageFile) => {
    try {
      console.log('Uploading profile image...');
      const formData = new FormData();
      formData.append('profileImage', imageFile);

      const customApi = axios.create({
        baseURL: API_URL,
        withCredentials: true,
      });

      const token = localStorage.getItem("token");
      if (token) {
        customApi.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      }

      console.log('Upload URL:', `${API_URL}/profile/upload-image`);
      console.log('Token present:', !!token);

      const response = await customApi.post("/profile/upload-image", formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      console.log('Upload response:', response.data);

      if (response.data && response.data.profileImage) {
        const currentUser = JSON.parse(localStorage.getItem("user") || '{}');
        currentUser.profileImage = response.data.profileImage;
        localStorage.setItem("user", JSON.stringify(currentUser));
      }

      return response.data;
    } catch (error) {
      console.error('Upload error:', error);
      throw error.response?.data || { error: "Erreur lors du téléchargement de l'image de profil" };
    }
  },

  forgotPassword: async (email) => {
    try {
      const response = await api.post("/auth/forgot-password", { email });
      return response.data;
    } catch (error) {
      if (error.response?.data?.testCode) {
        throw {
          ...error.response.data,
          testCode: error.response.data.testCode
        };
      }
      throw error.response?.data || { error: "Erreur lors de la demande de réinitialisation du mot de passe" };
    }
  },

  verifyOTP: async (email, otp) => {
    try {
      const response = await api.post("/auth/verify-otp", { email, otp });
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: "Code invalide ou expiré" };
    }
  },

  resetPasswordWithOTP: async (email, otp, password) => {
    try {
      const response = await api.post("/auth/reset-password-otp", { email, otp, password });

      if (response.data.token) {
        localStorage.setItem("token", response.data.token);
        localStorage.setItem("user", JSON.stringify(response.data.user));

        api.defaults.headers.common["Authorization"] = `Bearer ${response.data.token}`;

        console.log("Authentification réussie après réinitialisation du mot de passe");
      }

      return response.data;
    } catch (error) {
      console.error("Erreur lors de la réinitialisation du mot de passe:", error);
      throw error.response?.data || { error: "Erreur lors de la réinitialisation du mot de passe" };
    }
  },
};

export default authService;