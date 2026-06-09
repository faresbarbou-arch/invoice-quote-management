import api from './api';

const bonLivraisonService = {
  getAllBonLivraisons: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams();

      if (params.statut) queryParams.append('statut', params.statut);
      if (params.livreurId) queryParams.append('livreurId', params.livreurId);
      if (params.clientId) queryParams.append('clientId', params.clientId);
      if (params.dateDebut) queryParams.append('dateDebut', params.dateDebut);
      if (params.dateFin) queryParams.append('dateFin', params.dateFin);
      if (params.search) queryParams.append('search', params.search);

      const queryString = queryParams.toString();
      const url = queryString ? `/bon-livraisons?${queryString}` : '/bon-livraisons';

      const response = await api.get(url);
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération des bons de livraison:', error);
      throw error;
    }
  },

  getBonLivraisonById: async (id) => {
    try {
      const response = await api.get(`/bon-livraisons/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération du bon de livraison:', error);
      throw error;
    }
  },

  createBonLivraison: async (bonLivraisonData) => {
    try {
      const response = await api.post('/bon-livraisons', bonLivraisonData);
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la création du bon de livraison:', error);
      throw error;
    }
  },

  updateBonLivraison: async (id, bonLivraisonData) => {
    try {
      const response = await api.put(`/bon-livraisons/${id}`, bonLivraisonData);
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la mise à jour du bon de livraison:', error);
      throw error;
    }
  },

  deleteBonLivraison: async (id) => {
    try {
      const response = await api.delete(`/bon-livraisons/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la suppression du bon de livraison:', error);
      throw error;
    }
  },

  updateStatutBonLivraison: async (id, statutData) => {
    try {
      const response = await api.put(`/bon-livraisons/${id}/statut`, statutData);
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la mise à jour du statut:', error);
      throw error;
    }
  },

  getStatistiquesLivraisons: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams();

      if (params.dateDebut) queryParams.append('dateDebut', params.dateDebut);
      if (params.dateFin) queryParams.append('dateFin', params.dateFin);

      const queryString = queryParams.toString();
      const url = queryString ? `/bon-livraisons/statistiques?${queryString}` : '/bon-livraisons/statistiques';

      const response = await api.get(url);
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération des statistiques:', error);
      throw error;
    }
  },

  validateBonLivraisonData: (bonLivraisonData) => {
    const errors = {};

    if (!bonLivraisonData.clientId) {
      errors.clientId = 'Le client est obligatoire';
    }

    if (!bonLivraisonData.livreurId) {
      errors.livreurId = 'Le livreur est obligatoire';
    }

    if (!bonLivraisonData.dateLivraison) {
      errors.dateLivraison = 'La date de livraison est obligatoire';
    }

    if (!bonLivraisonData.lignes || bonLivraisonData.lignes.length === 0) {
      errors.lignes = 'Au moins une ligne de produit est obligatoire';
    } else {
      bonLivraisonData.lignes.forEach((ligne, index) => {
        if (!ligne.produitId) {
          errors[`ligne_${index}_produit`] = `Le produit est obligatoire pour la ligne ${index + 1}`;
        }
        if (!ligne.quantiteLivree || ligne.quantiteLivree <= 0) {
          errors[`ligne_${index}_quantite`] = `La quantité livrée doit être supérieure à 0 pour la ligne ${index + 1}`;
        }
        if (!ligne.quantiteCommandee || ligne.quantiteCommandee <= 0) {
          errors[`ligne_${index}_commandee`] = `La quantité commandée doit être supérieure à 0 pour la ligne ${index + 1}`;
        }
      });
    }

    if (!bonLivraisonData.adresseLivraison?.adresse) {
      errors.adresseLivraison = 'L\'adresse de livraison est obligatoire';
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  },

  formatBonLivraisonForDisplay: (bonLivraison) => {
    return {
      ...bonLivraison,
      statutLabel: bonLivraisonService.getStatutLabel(bonLivraison.statut),
      dateLivraisonFormatee: new Date(bonLivraison.dateLivraison).toLocaleDateString('fr-FR'),
      montantTotalFormate: bonLivraisonService.formatMontant(bonLivraison.montantTotal),
      pourcentageLivraison: bonLivraisonService.calculatePourcentageLivraison(bonLivraison.lignes),
      clientNom: bonLivraison.clientId?.nom || 'Client inconnu',
      livreurNom: bonLivraison.livreurId ?
        `${bonLivraison.livreurId.prenom} ${bonLivraison.livreurId.nom}` :
        'Livreur inconnu'
    };
  },

  calculatePourcentageLivraison: (lignes) => {
    if (!lignes || lignes.length === 0) return 0;

    const totalCommande = lignes.reduce((sum, ligne) => sum + (ligne.quantiteCommandee || 0), 0);
    const totalLivre = lignes.reduce((sum, ligne) => sum + (ligne.quantiteLivree || 0), 0);

    return totalCommande > 0 ? Math.round((totalLivre / totalCommande) * 100) : 0;
  },

  formatMontant: (montant) => {
    if (!montant) return '0,00 DT';
    return new Intl.NumberFormat('fr-TN', {
      style: 'currency',
      currency: 'TND',
      minimumFractionDigits: 2
    }).format(montant).replace('TND', 'DT');
  },

  getStatutLabel: (statut) => {
    const statutLabels = {
      'EN_PREPARATION': 'En préparation',
      'EN_COURS': 'En cours',
      'LIVREE': 'Livrée',
      'PARTIELLEMENT_LIVREE': 'Partiellement livrée',
      'ECHEC': 'Échec',
      'ANNULEE': 'Annulée',
      'RETOURNEE': 'Retournée'
    };
    return statutLabels[statut] || statut;
  },

  getStatutColor: (statut) => {
    const statutColors = {
      'EN_PREPARATION': 'info',
      'EN_COURS': 'warning',
      'LIVREE': 'success',
      'PARTIELLEMENT_LIVREE': 'warning',
      'ECHEC': 'error',
      'ANNULEE': 'default',
      'RETOURNEE': 'secondary'
    };
    return statutColors[statut] || 'default';
  },

  getStatutOptions: () => {
    return [
      { value: 'EN_PREPARATION', label: 'En préparation' },
      { value: 'EN_COURS', label: 'En cours' },
      { value: 'LIVREE', label: 'Livrée' },
      { value: 'PARTIELLEMENT_LIVREE', label: 'Partiellement livrée' },
      { value: 'ECHEC', label: 'Échec' },
      { value: 'ANNULEE', label: 'Annulée' },
      { value: 'RETOURNEE', label: 'Retournée' }
    ];
  },

  canEdit: (bonLivraison) => {
    return ['EN_PREPARATION', 'EN_COURS'].includes(bonLivraison.statut);
  },

  canDelete: (bonLivraison) => {
    return ['EN_PREPARATION', 'ANNULEE'].includes(bonLivraison.statut);
  },

  createEmptyLigne: () => {
    return {
      produitId: '',
      nomProduit: '',
      description: '',
      quantiteLivree: 0,
      quantiteCommandee: 0,
      unite: 'unité',
      prixUnitaire: 0,
      montantLigne: 0,
      notes: ''
    };
  },

  calculateMontantLigne: (ligne) => {
    return (ligne.quantiteLivree || 0) * (ligne.prixUnitaire || 0);
  },

  calculateMontantTotal: (lignes, tauxTVA = 19) => {
    const montantHT = lignes.reduce((total, ligne) => {
      return total + bonLivraisonService.calculateMontantLigne(ligne);
    }, 0);

    const montantTTC = montantHT * (1 + tauxTVA / 100);

    return {
      montantHT,
      montantTTC,
      montantTotal: montantTTC
    };
  },

  generatePdf: async (id) => {
    try {
      const response = await api.get(`/bon-livraisons/${id}/pdf`, {
        responseType: 'blob'
      });
      console.log("Response from generatePdf:", response);

      if (response.data.type !== 'application/pdf' && !response.headers['content-type']?.includes('application/pdf')) {
        throw new Error('La réponse du serveur n\'est pas un PDF valide');
      }

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bon-livraison-${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      return response.data;
    } catch (error) {
      console.error(`Erreur lors de la génération du PDF pour le bon de livraison ${id}:`, error);

      let errorMessage = 'Erreur lors de la génération du PDF';
      if (error.response) {
        console.error("Réponse du serveur:", error.response.data);
        console.error("Statut:", error.response.status);

        if (error.response.status === 404) {
          errorMessage = 'Bon de livraison non trouvé';
        } else if (error.response.status === 500) {
          errorMessage = 'Erreur serveur lors de la génération du PDF';
        } else if (error.response.data?.error) {
          errorMessage = error.response.data.error;
        }
      }

      alert(`Erreur lors de la génération du PDF: ${errorMessage}`);
      throw new Error(errorMessage);
    }
  },

  print: async (id) => {
    try {
      const response = await api.get(`/bon-livraisons/${id}/print`, {
        responseType: 'blob'
      });
      console.log("Response from print:", response);

      if (response.data.type !== 'application/pdf' && !response.headers['content-type']?.includes('application/pdf')) {
        throw new Error('La réponse du serveur n\'est pas un PDF valide');
      }

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);

      const printWindow = window.open(url, '_blank', 'width=800,height=600');

      if (printWindow) {
        printWindow.onload = () => {
          setTimeout(() => {
            printWindow.print();
            setTimeout(() => {
              printWindow.close();
            }, 1000);
          }, 500);
        };
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 5000);

      return response.data;
    } catch (error) {
      console.error(`Erreur lors de l'impression du bon de livraison ${id}:`, error);

      let errorMessage = 'Erreur lors de l\'impression';
      if (error.response) {
        console.error("Réponse du serveur:", error.response.data);
        console.error("Statut:", error.response.status);

        if (error.response.status === 404) {
          errorMessage = 'Bon de livraison non trouvé';
        } else if (error.response.status === 500) {
          errorMessage = 'Erreur serveur lors de la préparation de l\'impression';
        } else if (error.response.data?.error) {
          errorMessage = error.response.data.error;
        }
      }

      alert(`Erreur lors de l'impression: ${errorMessage}`);
      throw new Error(errorMessage);
    }
  },

  sendEmail: async (id, emailData = {}) => {
    try {
      if (emailData.to && !bonLivraisonService.validateEmail(emailData.to)) {
        throw new Error('Adresse email invalide');
      }

      const response = await api.post(`/bon-livraisons/${id}/email`, emailData);
      console.log("Response from sendEmail:", response.data);

      alert("Email envoyé avec succès !");
      return response.data;
    } catch (error) {
      console.error(`Erreur lors de l'envoi de l'email pour le bon de livraison ${id}:`, error);

      let errorMessage = 'Erreur lors de l\'envoi de l\'email';
      if (error.response) {
        console.error("Réponse du serveur:", error.response.data);
        console.error("Statut:", error.response.status);

        if (error.response.status === 404) {
          errorMessage = 'Bon de livraison non trouvé';
        } else if (error.response.status === 400) {
          errorMessage = error.response.data?.error || 'Données email invalides';
        } else if (error.response.status === 500) {
          errorMessage = 'Erreur serveur lors de l\'envoi de l\'email';
        } else if (error.response.data?.error) {
          errorMessage = error.response.data.error;
        }
      }

      alert(`Erreur lors de l'envoi de l'email: ${errorMessage}`);
      throw new Error(errorMessage);
    }
  },

  validateEmail: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
};

bonLivraisonService.validateBonLivraisonData = (data) => {
  const errors = {};

  if (!data.livreurId) {
    errors.livreurId = 'Le livreur est obligatoire';
  }

  if (!data.factureId) {
    errors.factureId = 'La facture est obligatoire';
  }

  if (!data.clientId) {
    errors.clientId = 'Le client est obligatoire';
  }

  if (!data.dateLivraison) {
    errors.dateLivraison = 'La date de livraison est obligatoire';
  }

  if (!data.lignes || data.lignes.length === 0) {
    errors.lignes = 'Au moins une ligne de produit est obligatoire';
  }

  if (!data.adresseLivraison || !data.adresseLivraison.adresse) {
    errors.adresseLivraison = 'L\'adresse de livraison est obligatoire';
  }

  if (!data.montantTotal || data.montantTotal <= 0) {
    errors.montantTotal = 'Le montant total doit être supérieur à 0';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

export default bonLivraisonService;
