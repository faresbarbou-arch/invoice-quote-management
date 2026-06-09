const mongoose = require('mongoose');
require('dotenv').config();

const UserModel = require('../models/UserModel');
const ClientModel = require('../models/ClientModel');
const ProduitModel = require('../models/ProduitModel');
const DevisModel = require('../models/DevisModel');
const FactureModel = require('../models/FactureModel');
const LivreurModel = require('../models/LivreurModel');
const EntrepriseModel = require('../models/EntrepriseModel');
const AbonnementModel = require('../models/AbonnementModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

async function checkData() {
  try {
    console.log('🔍 VÉRIFICATION DES DONNÉES EXISTANTES');
    console.log('=====================================');

    const entreprises = await EntrepriseModel.find({});
    const abonnements = await AbonnementModel.find({});
    const users = await UserModel.find({});
    const produits = await ProduitModel.find({});
    const clients = await ClientModel.find({});
    const devis = await DevisModel.find({});
    const factures = await FactureModel.find({});
    const livreurs = await LivreurModel.find({});

    console.log('📊 ÉTAT ACTUEL DE LA BASE DE DONNÉES :');
    console.log('  🏢 Entreprises :', entreprises.length);
    console.log('  💳 Abonnements :', abonnements.length);
    console.log('  👥 Utilisateurs :', users.length);
    console.log('  📦 Produits :', produits.length);
    console.log('  👤 Clients :', clients.length);
    console.log('  📋 Devis :', devis.length);
    console.log('  🧾 Factures :', factures.length);
    console.log('  🚚 Livreurs :', livreurs.length);

    if (users.length > 0) {
      console.log('\n👥 UTILISATEURS DÉTAILS :');
      users.forEach(user => {
        console.log(`  - ${user.nom} (${user.email}) - ${user.role}`);
      });
    }

    if (devis.length > 0) {
      console.log('\n📋 DEVIS DÉTAILS :');
      devis.forEach(d => {
        console.log(`  - ${d.numéro} - ${d.statut} - ${d.total}€`);
      });
    }

    if (factures.length > 0) {
      console.log('\n🧾 FACTURES DÉTAILS :');
      factures.forEach(f => {
        console.log(`  - ${f.numero} - ${f.statut} - ${f.total}€`);
      });
    } else {
      console.log('\n❌ AUCUNE FACTURE TROUVÉE');
    }

    return {
      entreprises: entreprises.length,
      abonnements: abonnements.length,
      users: users.length,
      produits: produits.length,
      clients: clients.length,
      devis: devis.length,
      factures: factures.length,
      livreurs: livreurs.length,
      data: { entreprises, abonnements, users, produits, clients, devis, factures, livreurs }
    };

  } catch (error) {
    console.error('❌ Erreur lors de la vérification :', error);
    return null;
  }
}

async function generateMissingData() {
  try {
    const checkResult = await checkData();
    
    if (!checkResult) {
      throw new Error('Impossible de vérifier les données existantes');
    }

    const { data } = checkResult;

    if (data.clients.length > 0 && data.produits.length > 0 && data.users.length > 0) {
      
      console.log('\n🔧 GÉNÉRATION DES DONNÉES MANQUANTES...');

      if (data.devis.length < 15) {
        console.log('📋 Génération de devis supplémentaires...');
        await generateDevis(data.clients, data.produits, data.users, 15 - data.devis.length);
      }

      if (data.factures.length < 20) {
        console.log('🧾 Génération de factures...');
        await generateFactures(data.clients, data.produits, data.users, data.devis, 20);
      }

      if (data.livreurs.length < 8) {
        console.log('🚚 Génération de livreurs...');
        await generateLivreurs(data.users, 8);
      }

      console.log('\n✅ GÉNÉRATION TERMINÉE - VÉRIFICATION FINALE :');
      await checkData();
    }

  } catch (error) {
    console.error('❌ Erreur lors de la génération :', error);
  } finally {
    mongoose.connection.close();
  }
}

async function generateDevis(clients, produits, users, count) {
  const vendeurs = users.filter(u => u.role === 'VENDEUR');
  const statutsDevis = ['DRAFT', 'PENDING', 'ACCEPTED', 'REJECTED'];
  const devisData = [];

  for (let i = 0; i < count; i++) {
    const client = clients[Math.floor(Math.random() * clients.length)];
    const vendeur = vendeurs[Math.floor(Math.random() * vendeurs.length)];
    const produit = produits[Math.floor(Math.random() * produits.length)];
    
    const quantite = Math.floor(Math.random() * 5) + 1;
    const prixUnitaire = produit.prix;
    const montantHT = prixUnitaire * quantite;
    const montantTTC = montantHT * 1.2;
    
    const devis = {
      numéro: 'DEV-2024-' + String(Date.now() + i).slice(-4),
      clientId: client._id,
      vendeurId: vendeur._id,
      dateCréation: new Date(),
      dateValidite: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      lignes: [{
        produit: produit._id,
        description: produit.nom,
        quantite: quantite,
        prixUnitaire: prixUnitaire,
        montantHT: montantHT,
        montantTTC: montantTTC
      }],
      statut: statutsDevis[Math.floor(Math.random() * statutsDevis.length)],
      total: montantTTC,
      montantHT: montantHT,
      montantTTC: montantTTC,
      tauxTVA: 20,
      notes: 'Devis généré automatiquement'
    };
    
    devisData.push(devis);
  }

  const inserted = await DevisModel.insertMany(devisData);
  console.log(`✅ ${inserted.length} devis ajoutés`);
  return inserted;
}

async function generateFactures(clients, produits, users, devis, count) {
  try {
    const testFacture = new FactureModel({
      numero: 'TEST-001',
      clientId: clients[0]._id,
      total: 100,
      statut: 'PENDING'
    });
    
    await testFacture.validate();
    console.log('✅ Modèle de facture validé');
    
    const vendeurs = users.filter(u => u.role === 'VENDEUR');
    const statutsFactures = ['PAID', 'PENDING', 'OVERDUE', 'CANCELLED'];
    const facturesData = [];

    for (let i = 0; i < count; i++) {
      const client = clients[Math.floor(Math.random() * clients.length)];
      const vendeur = vendeurs[Math.floor(Math.random() * vendeurs.length)];
      const produit = produits[Math.floor(Math.random() * produits.length)];
      
      const quantite = Math.floor(Math.random() * 3) + 1;
      const prixUnitaire = produit.prix;
      const montantHT = prixUnitaire * quantite;
      const montantTTC = montantHT * 1.2;
      
      const facture = {
        numero: 'FAC-2024-' + String(Date.now() + i).slice(-4),
        clientId: client._id,
        vendeurId: vendeur._id,
        dateCreation: new Date(),
        dateEcheance: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        lignes: [{
          produit: produit._id,
          description: produit.nom,
          quantite: quantite,
          prixUnitaire: prixUnitaire,
          montantHT: montantHT,
          montantTTC: montantTTC
        }],
        statut: statutsFactures[Math.floor(Math.random() * statutsFactures.length)],
        total: montantTTC,
        montantHT: montantHT,
        montantTTC: montantTTC,
        tauxTVA: 20,
        notes: 'Facture générée automatiquement'
      };
      
      facturesData.push(facture);
    }

    const inserted = await FactureModel.insertMany(facturesData);
    console.log(`✅ ${inserted.length} factures ajoutées`);
    return inserted;
    
  } catch (error) {
    console.log('❌ Erreur avec le modèle de facture :', error.message);
    console.log('📋 Génération de factures reportée - modèle à vérifier');
    return [];
  }
}

async function generateLivreurs(users, count) {
  const responsables = users.filter(u => u.role === 'RESPONSABLE');
  
  if (responsables.length === 0) {
    console.log('❌ Aucun responsable trouvé pour les livreurs');
    return [];
  }

  const livreursData = [
    {
      nom: "Deliveroo",
      prenom: "Marc",
      email: "marc.deliveroo@gmail.com",
      telephone: "06.12.34.56.78",
      adresse: "10 Rue de la Livraison, Paris, 75001",
      vehicule: "Vélo électrique",
      zonesLivraison: ["75001", "75002", "75003"],
      disponible: true,
      actif: true,
      responsableId: responsables[0]._id
    },
    {
      nom: "Transport",
      prenom: "Sophie",
      email: "sophie.transport@outlook.fr",
      telephone: "06.98.76.54.32",
      adresse: "25 Avenue du Transport, Lyon, 69001",
      vehicule: "Scooter",
      zonesLivraison: ["69001", "69002"],
      disponible: true,
      actif: true,
      responsableId: responsables[0]._id
    }
  ];

  try {
    const inserted = await LivreurModel.insertMany(livreursData);
    console.log(`✅ ${inserted.length} livreurs ajoutés`);
    return inserted;
  } catch (error) {
    console.log('❌ Erreur lors de l\'insertion des livreurs :', error.message);
    return [];
  }
}

if (require.main === module) {
  generateMissingData();
}

module.exports = { checkData, generateMissingData };
