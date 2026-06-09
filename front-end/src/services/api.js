import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

api.interceptors.response.use(
  (response) => {
    if (response.data && response.data.redirect === true) {
      const role = response.data.role || JSON.parse(localStorage.getItem("user"))?.role;

      if (role === 'ADMIN') {
        window.location.href = "/admin/analytics";
      } else if (role === 'RESPONSABLE') {
        window.location.href = "/responsable/analytics";
      } else if (role === 'VENDEUR') {
        window.location.href = "/vendeur/analytics";
      } else if (role === 'CLIENT') {
        window.location.href = "/client/dashboard";
      } else {
        window.location.href = "/";
      }
    }
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }

    if (error.response && error.response.status === 403) {
      const userStr = localStorage.getItem("user");
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          if (user.role === 'ADMIN') {
            window.location.href = "/admin/analytics";
          } else if (user.role === 'RESPONSABLE') {
            window.location.href = "/responsable/analytics";
          } else if (user.role === 'VENDEUR') {
            window.location.href = "/vendeur/analytics";
          } else if (user.role === 'CLIENT') {
            window.location.href = "/client/dashboard";
          } else {
            window.location.href = "/";
          }
          return Promise.reject(error);
        } catch (e) {
          console.error("Erreur lors du parsing de l'utilisateur:", e);
        }
      }
      window.location.href = "/";
    }

    if (!error.response) {
      console.error('Erreur réseau:', error.message);
      error.customMessage = 'Erreur de connexion au serveur. Veuillez réessayer.';

      console.error('Détails de l\'erreur réseau:', {
        message: error.message,
        code: error.code,
        stack: error.stack,
        config: error.config ? {
          url: error.config.url,
          method: error.config.method,
          headers: error.config.headers,
          timeout: error.config.timeout
        } : 'No config available'
      });
    } else {
      console.error('Erreur API avec réponse:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data,
        headers: error.response.headers,
        config: error.config ? {
          url: error.config.url,
          method: error.config.method
        } : 'No config available'
      });
    }

    return Promise.reject(error);
  },
);

export default api;