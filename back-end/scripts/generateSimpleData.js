const mongoose = require('mongoose');
require('dotenv').config();

const UserModel = require('../models/UserModel');
const ClientModel = require('../models/ClientModel');
const ProduitModel = require('../models/ProduitModel');
const DevisModel = require('../models/DevisModel');
const FactureModel = require('../models/FactureModel');
const LivreurModel = require('../models/LivreurModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

const randomChoice = (array) => array[Math.floor(Math.random() * array.length)];
const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const livreurs = [
  {
    nom: "Marc Deliveroo",
    email: "marc.deliveroo@gmail.com",
    telephone: "06.12.34.56.78",
    adresse: "10 Rue de la Livraison, Paris, 75001",
    vehicule: "Vélo électrique",
    zonesLivraison: ["75001", "75002", "75003", "75004"],
    disponible: true,
    actif: true
  },
  {
    nom: "Sophie Transport",
    email: "sophie.transport@outlook.fr",
    telephone: "06.98.76.54.32",
    adresse: "25 Avenue du Transport, Lyon, 69001",
    vehicule: "Scooter",
    zonesLivraison: ["69001", "69002", "69003"],
    disponible: true,
    actif: true
  },
  {
    nom: "Pierre Express",
    email: "pierre.express@yahoo.fr",
    telephone: "06.11.22.33.44",
    adresse: "8 Boulevard Rapide, Marseille, 13001",
    vehicule: "Camionnette",
    zonesLivraison: ["13001", "13002", "13003", "13004", "13005"],
    disponible: false,
    actif: true
  },
  {
    nom: "Marie Speed",
    email: "marie.speed@free.fr",
    telephone: "06.55.66.77.88",
    adresse: "15 Place de la Vitesse, Toulouse, 31000",
    vehicule: "Vélo",
    zonesLivraison: ["31000", "31100", "31200"],
    disponible: true,
    actif: true
  },
  {
    nom: "Antoine Coursier",
    email: "antoine.coursier@orange.fr",
    telephone: "06.99.88.77.66",
    adresse: "12 Rue du Coursier, Nice, 06000",
    vehicule: "Moto",
    zonesLivraison: ["06000", "06100", "06200"],
    disponible: true,
    actif: true
  },
  {
    nom: "Camille Rapid",
    email: "camille.rapid@sfr.fr",
    telephone: "06.44.55.66.77",
    adresse: "18 Avenue de la Course, Strasbourg, 67000",
    vehicule: "Vélo électrique",
    zonesLivraison: ["67000", "67100"],
    disponible: true,
    actif: true
  },
  {
    nom: "Thomas Livraison",
    email: "thomas.livraison@laposte.net",
    telephone: "06.33.44.55.66",
    adresse: "9 Rue de la Distribution, Nantes, 44000",
    vehicule: "Camionnette",
    zonesLivraison: ["44000", "44100", "44200", "44300"],
    disponible: false,
    actif: true
  },
  {
    nom: "Julie Expédition",
    email: "julie.expedition@numericable.fr",
    telephone: "06.22.33.44.55",
    adresse: "7 Place de l'Expédition, Bordeaux, 33000",
    vehicule: "Scooter",
    zonesLivraison: ["33000", "33100", "33200"],
    disponible: true,
    actif: true
  }
];

async function generateSimpleData() {
  try {
    console.log('🚀 Génération des données manquantes...');

    const clients = await ClientModel.find({});
    const produits = await ProduitModel.find({});
    const vendeurs = await UserModel.find({ role: 'VENDEUR' });

    console.log('📊 Données existantes :');
    console.log('  - Clients : ' + clients.length);
    console.log('  - Produits : ' + produits.length);
    console.log('  - Vendeurs : ' + vendeurs.length);

    if (clients.length === 0 || produits.length === 0 || vendeurs.length === 0) {
      throw new Error('Données de base manquantes. Veuillez d\'abord exécuter les autres scripts.');
    }

    console.log('🚚 Insertion des livreurs...');
    await LivreurModel.deleteMany({});
    const livreursInserted = await LivreurModel.insertMany(livreurs);
    console.log('✅ ' + livreursInserted.length + ' livreurs insérés');

    console.log('📋 Génération des devis...');
    await DevisModel.deleteMany({});
    
    const devisData = [];
    const statutsDevis = ['DRAFT', 'PENDING', 'ACCEPTED', 'REJECTED'];
    
    for (let i = 0; i < 10; i++) {
      const client = randomChoice(clients);
      const vendeur = randomChoice(vendeurs);
      const produit = randomChoice(produits);
      
      const quantite = randomBetween(1, 5);
      const prixUnitaire = produit.prix;
      const montantHT = prixUnitaire * quantite;
      const montantTTC = montantHT * 1.2; // TVA 20%
      
      const devis = {
        numéro: 'DEV-2024-' + String(i + 1).padStart(4, '0'),
        clientId: client._id,
        vendeurId: vendeur._id,
        dateCréation: new Date(),
        dateValidite: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // +30 jours
        lignes: [{
          produit: produit._id,
          description: produit.nom,
          quantite: quantite,
          prixUnitaire: prixUnitaire,
          montantHT: montantHT,
          montantTTC: montantTTC
        }],
        statut: randomChoice(statutsDevis),
        total: montantTTC,
        montantHT: montantHT,
        montantTTC: montantTTC,
        tauxTVA: 20,
        notes: 'Devis généré automatiquement pour test'
      };
      
      devisData.push(devis);
    }
    
    const devisInserted = await DevisModel.insertMany(devisData);
    console.log('✅ ' + devisInserted.length + ' devis insérés');

    console.log('🧾 Génération des factures...');
    await FactureModel.deleteMany({});
    
    console.log('📋 Génération des factures reportée - vérification du modèle nécessaire');

    console.log('🎉 Génération terminée !');
    console.log('📊 Résumé :');
    console.log('  - Livreurs : ' + livreursInserted.length);
    console.log('  - Devis : ' + devisInserted.length);

  } catch (error) {
    console.error('❌ Erreur lors de la génération :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  generateSimpleData();
}

module.exports = { generateSimpleData };
