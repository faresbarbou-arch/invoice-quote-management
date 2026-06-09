const mongoose = require('mongoose');
require('dotenv').config();

const UserModel = require('../models/UserModel');
const ClientModel = require('../models/ClientModel');
const ProduitModel = require('../models/ProduitModel');
const DevisModel = require('../models/DevisModel');
const FactureModel = require('../models/FactureModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

const randomDate = (start, end) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const randomChoice = (array) => array[Math.floor(Math.random() * array.length)];

const generateLignesProduits = (produits, minItems = 1, maxItems = 5) => {
  const numItems = randomBetween(minItems, maxItems);
  const selectedProduits = [];
  
  for (let i = 0; i < numItems; i++) {
    const produit = randomChoice(produits);
    const quantite = randomBetween(1, 10);
    const prixUnitaire = produit.prix;
    const remise = Math.random() < 0.3 ? randomBetween(5, 20) : 0; // 30% de chance d'avoir une remise
    
    selectedProduits.push({
      produit: produit._id,
      nomProduit: produit.nom,
      description: produit.description,
      quantite: quantite,
      prixUnitaire: prixUnitaire,
      remise: remise,
      tva: produit.tva || 20,
      sousTotal: (prixUnitaire * quantite * (100 - remise)) / 100
    });
  }
  
  return selectedProduits;
};

const calculateTotals = (lignes) => {
  const sousTotal = lignes.reduce((sum, ligne) => sum + ligne.sousTotal, 0);
  const totalRemise = lignes.reduce((sum, ligne) => sum + (ligne.prixUnitaire * ligne.quantite * ligne.remise / 100), 0);
  const totalHT = sousTotal;
  const totalTVA = lignes.reduce((sum, ligne) => sum + (ligne.sousTotal * ligne.tva / 100), 0);
  const totalTTC = totalHT + totalTVA;
  
  return {
    sousTotal: Math.round(sousTotal * 100) / 100,
    totalRemise: Math.round(totalRemise * 100) / 100,
    totalHT: Math.round(totalHT * 100) / 100,
    totalTVA: Math.round(totalTVA * 100) / 100,
    totalTTC: Math.round(totalTTC * 100) / 100
  };
};

async function generateDevisFactures() {
  try {
    console.log('🚀 Début de la génération des devis et factures...');

    const clients = await ClientModel.find({}).populate('vendeurId');
    const produits = await ProduitModel.find({});
    const vendeurs = await UserModel.find({ role: 'VENDEUR' });

    if (clients.length === 0 || produits.length === 0 || vendeurs.length === 0) {
      throw new Error('Données manquantes. Veuillez d\'abord exécuter generateTestData.js');
    }

    console.log('📊 Données récupérées :');
    console.log('  - Clients : ' + clients.length);
    console.log('  - Produits : ' + produits.length);
    console.log('  - Vendeurs : ' + vendeurs.length);

    await Promise.all([
      DevisModel.deleteMany({}),
      FactureModel.deleteMany({})
    ]);

    console.log('📋 Génération des devis...');
    const devis = [];
    const statutsDevis = ['BROUILLON', 'EN_ATTENTE', 'ACCEPTE', 'REJETE'];
    
    for (let i = 0; i < 15; i++) {
      const client = randomChoice(clients);
      const vendeur = client.vendeurId;
      const lignes = generateLignesProduits(produits, 1, 4);
      const totaux = calculateTotals(lignes);
      const statut = randomChoice(statutsDevis);
      
      const dateCreation = randomDate(new Date('2024-01-01'), new Date());
      let dateValidite = new Date(dateCreation);
      dateValidite.setDate(dateValidite.getDate() + 30); // Validité de 30 jours
      
      const devisData = {
        numero: 'DEV-2024-' + String(i + 1).padStart(4, '0'),
        client: client._id,
        vendeur: vendeur._id,
        dateCreation: dateCreation,
        dateValidite: dateValidite,
        statut: statut,
        lignes: lignes,
        sousTotal: totaux.sousTotal,
        totalRemise: totaux.totalRemise,
        totalHT: totaux.totalHT,
        totalTVA: totaux.totalTVA,
        totalTTC: totaux.totalTTC,
        conditions: "Devis valable 30 jours. Paiement à 30 jours fin de mois.",
        notes: "Merci pour votre confiance. N'hésitez pas à nous contacter pour toute question.",
        actif: true
      };

      if (statut === 'ACCEPTE') {
        devisData.dateAcceptation = randomDate(dateCreation, new Date());
      } else if (statut === 'REJETE') {
        devisData.dateRejet = randomDate(dateCreation, new Date());
        devisData.motifRejet = randomChoice([
          'Prix trop élevé',
          'Délais trop longs',
          'Produits non conformes',
          'Budget insuffisant'
        ]);
      }

      devis.push(devisData);
    }

    const devisInserted = await DevisModel.insertMany(devis);
    console.log('✅ ' + devisInserted.length + ' devis insérés');

    console.log('🧾 Génération des factures...');
    const factures = [];
    const statutsFactures = ['PAYEE', 'EN_ATTENTE', 'EN_RETARD', 'ANNULEE'];
    const modesPaiement = ['VIREMENT', 'CHEQUE', 'CARTE_BANCAIRE', 'ESPECES', 'PRELEVEMENT'];
    
    const devisAcceptes = devisInserted.filter(d => d.statut === 'ACCEPTE');
    let factureCounter = 1;
    
    for (const devisAccepte of devisAcceptes) {
      if (Math.random() < 0.8) { // 80% des devis acceptés deviennent des factures
        const client = clients.find(c => c._id.toString() === devisAccepte.client.toString());
        const vendeur = client.vendeurId;
        
        const dateCreation = randomDate(devisAccepte.dateAcceptation || devisAccepte.dateCreation, new Date());
        let dateEcheance = new Date(dateCreation);
        dateEcheance.setDate(dateEcheance.getDate() + 30); // Échéance à 30 jours
        
        const statut = randomChoice(statutsFactures);
        
        const factureData = {
          numero: 'FAC-2024-' + String(factureCounter).padStart(4, '0'),
          client: client._id,
          vendeur: vendeur._id,
          devis: devisAccepte._id,
          dateCreation: dateCreation,
          dateEcheance: dateEcheance,
          statut: statut,
          lignes: devisAccepte.lignes,
          sousTotal: devisAccepte.sousTotal,
          totalRemise: devisAccepte.totalRemise,
          totalHT: devisAccepte.totalHT,
          totalTVA: devisAccepte.totalTVA,
          totalTTC: devisAccepte.totalTTC,
          modePaiement: randomChoice(modesPaiement),
          conditions: "Paiement à 30 jours fin de mois. Pénalités de retard : 3 fois le taux légal.",
          notes: "Merci pour votre commande.",
          actif: true
        };

        if (statut === 'PAYEE') {
          factureData.datePaiement = randomDate(dateCreation, new Date());
          factureData.montantPaye = factureData.totalTTC;
        } else if (statut === 'EN_RETARD') {
          factureData.dateEcheance = randomDate(new Date('2024-01-01'), new Date(Date.now() - 86400000)); // Échéance dans le passé
        } else if (statut === 'ANNULEE') {
          factureData.dateAnnulation = randomDate(dateCreation, new Date());
          factureData.motifAnnulation = randomChoice([
            'Erreur de facturation',
            'Commande annulée par le client',
            'Produit non livré',
            'Erreur administrative'
          ]);
        }

        factures.push(factureData);
        factureCounter++;
      }
    }

    while (factures.length < 20) {
      const client = randomChoice(clients);
      const vendeur = client.vendeurId;
      const lignes = generateLignesProduits(produits, 1, 3);
      const totaux = calculateTotals(lignes);
      const statut = randomChoice(statutsFactures);
      
      const dateCreation = randomDate(new Date('2024-01-01'), new Date());
      let dateEcheance = new Date(dateCreation);
      dateEcheance.setDate(dateEcheance.getDate() + 30);
      
      const factureData = {
        numero: 'FAC-2024-' + String(factureCounter).padStart(4, '0'),
        client: client._id,
        vendeur: vendeur._id,
        dateCreation: dateCreation,
        dateEcheance: dateEcheance,
        statut: statut,
        lignes: lignes,
        sousTotal: totaux.sousTotal,
        totalRemise: totaux.totalRemise,
        totalHT: totaux.totalHT,
        totalTVA: totaux.totalTVA,
        totalTTC: totaux.totalTTC,
        modePaiement: randomChoice(modesPaiement),
        conditions: "Paiement à 30 jours fin de mois. Pénalités de retard : 3 fois le taux légal.",
        notes: "Merci pour votre commande.",
        actif: true
      };

      if (statut === 'PAYEE') {
        factureData.datePaiement = randomDate(dateCreation, new Date());
        factureData.montantPaye = factureData.totalTTC;
      } else if (statut === 'EN_RETARD') {
        factureData.dateEcheance = randomDate(new Date('2024-01-01'), new Date(Date.now() - 86400000));
      } else if (statut === 'ANNULEE') {
        factureData.dateAnnulation = randomDate(dateCreation, new Date());
        factureData.motifAnnulation = randomChoice([
          'Erreur de facturation',
          'Commande annulée par le client',
          'Produit non livré',
          'Erreur administrative'
        ]);
      }

      factures.push(factureData);
      factureCounter++;
    }

    const facturesInserted = await FactureModel.insertMany(factures);
    console.log('✅ ' + facturesInserted.length + ' factures insérées');

    console.log('🎉 Génération des devis et factures terminée avec succès !');
    console.log('📊 Résumé :');
    console.log('  - Devis : ' + devisInserted.length);
    console.log('  - Factures : ' + facturesInserted.length);

    const statsDevis = {};
    const statsFactures = {};
    
    devisInserted.forEach(d => {
      statsDevis[d.statut] = (statsDevis[d.statut] || 0) + 1;
    });
    
    facturesInserted.forEach(f => {
      statsFactures[f.statut] = (statsFactures[f.statut] || 0) + 1;
    });
    
    console.log('📈 Statistiques devis :', statsDevis);
    console.log('📈 Statistiques factures :', statsFactures);

  } catch (error) {
    console.error('❌ Erreur lors de la génération des devis et factures :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  generateDevisFactures();
}

module.exports = { generateDevisFactures };
