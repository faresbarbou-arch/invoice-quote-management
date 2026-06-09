import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
};

const getBlobHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/pdf, application/xml, image/png'
  };
};

const factureService = {
  getFactures: async () => {
    const response = await axios.get(`${API_URL}/factures`, { headers: getHeaders() });
    return response.data;
  },

  getFacture: async (id) => {
    const response = await axios.get(`${API_URL}/factures/${id}`, { headers: getHeaders() });
    return response.data;
  },

  createFacture: async (donneesFacture) => {
    const response = await axios.post(`${API_URL}/factures`, donneesFacture, { headers: getHeaders() });
    return response.data;
  },

  updateFacture: async (id, donneesFacture) => {
    const response = await axios.put(`${API_URL}/factures/${id}`, donneesFacture, { headers: getHeaders() });
    return response.data;
  },

  deleteFacture: async (id) => {
    const response = await axios.delete(`${API_URL}/factures/${id}`, { headers: getHeaders() });
    return response.data;
  },

  generatePdf: async (id) => {
    const response = await axios.get(`${API_URL}/factures/${id}/pdf`, {
      headers: getBlobHeaders(),
      responseType: 'blob'
    });
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.setAttribute('download', `facture-${id}.pdf`);
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    window.URL.revokeObjectURL(url);
    return response;
  },

  generateXml: async (id) => {
    const response = await axios.get(`${API_URL}/factures/${id}/xml`, {
      headers: getBlobHeaders(),
      responseType: 'blob'
    });
    const blob = new Blob([response.data], { type: 'application/xml' });
    const url = window.URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.setAttribute('download', `facture-${id}.xml`);
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    window.URL.revokeObjectURL(url);
    return response;
  },

  generateQrCode: async (id) => {
    const response = await axios.get(`${API_URL}/factures/${id}/qrcode`, {
      headers: getBlobHeaders(),
      responseType: 'blob'
    });
    const blob = new Blob([response.data], { type: 'image/png' });
    const url = window.URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.setAttribute('download', `qrcode-${id}.png`);
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    window.URL.revokeObjectURL(url);
    return response;
  },

  printFacture: async (id) => {
    const response = await axios.get(`${API_URL}/factures/${id}/print`, {
      headers: getBlobHeaders(),
      responseType: 'blob'
    });
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const fenetreImpression = window.open(url, '_blank');
    if (fenetreImpression) {
      fenetreImpression.onload = () => {
        setTimeout(() => {
          fenetreImpression.print();
        }, 1000);
      };
    }
    window.URL.revokeObjectURL(url);
    return response;
  },

  sendEmail: async (id, donneesEmail) => {
    const response = await axios.post(`${API_URL}/factures/${id}/email`, donneesEmail, { headers: getHeaders() });
    return response.data;
  },

  acceptFacture: async (id, commentaires = '') => {
    const response = await axios.put(`${API_URL}/factures/${id}/accepter`, { commentaires }, { headers: getHeaders() });
    return response.data;
  },

  rejectFacture: async (id, motifRefus) => {
    const response = await axios.put(`${API_URL}/factures/${id}/refuser`, { motifRefus }, { headers: getHeaders() });
    return response.data;
  },
  
  registerPayment: async (id) => {
    const response = await axios.put(`${API_URL}/factures/${id}`, { statut: 'PAID' }, { headers: getHeaders() });
    return response.data;
  }
};

export default factureService;