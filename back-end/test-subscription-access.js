/**
 * Script de test pour vérifier la gestion des abonnements des responsables
 * Ce script teste différents scénarios d'accès selon le statut de l'abonnement
 */

const mongoose = require('mongoose');
const User = require('./models/UserModel');
const Abonnement = require('./models/AbonnementModel');
const bcrypt = require('bcryptjs');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion-facture-devis';

async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connexion à MongoDB réussie');
  } catch (error) {
    console.error('❌ Erreur de connexion à MongoDB:', error);
    process.exit(1);
  }
}

async function createTestUsers() {
  console.log('\n📝 Création des utilisateurs de test...');

  await User.deleteMany({ email: { $regex: /test-responsable/ } });
  await Abonnement.deleteMany({});

  const hashedPassword = await bcrypt.hash('password123', 10);

  const responsableSansAbonnement = new User({
    nom: 'Responsable Sans Abonnement',
    email: 'test-responsable-sans-abonnement@example.com',
    motDePasse: hashedPassword,
    role: 'RESPONSABLE',
    nomEntreprise: 'Entreprise Test 1',
    adresseEntreprise: '123 Rue Test',
    telephoneEntreprise: '12345678',
    numeroFiscal: 'TN123456',
    abonnementActif: false
  });

  const responsableAbonnementInactif = new User({
    nom: 'Responsable Abonnement Inactif',
    email: 'test-responsable-inactif@example.com',
    motDePasse: hashedPassword,
    role: 'RESPONSABLE',
    nomEntreprise: 'Entreprise Test 2',
    adresseEntreprise: '456 Rue Test',
    telephoneEntreprise: '87654321',
    numeroFiscal: 'TN654321',
    abonnementActif: false
  });

  const responsableAbonnementExpire = new User({
    nom: 'Responsable Abonnement Expiré',
    email: 'test-responsable-expire@example.com',
    motDePasse: hashedPassword,
    role: 'RESPONSABLE',
    nomEntreprise: 'Entreprise Test 3',
    adresseEntreprise: '789 Rue Test',
    telephoneEntreprise: '11223344',
    numeroFiscal: 'TN112233',
    abonnementActif: true
  });

  const responsableAbonnementActif = new User({
    nom: 'Responsable Abonnement Actif',
    email: 'test-responsable-actif@example.com',
    motDePasse: hashedPassword,
    role: 'RESPONSABLE',
    nomEntreprise: 'Entreprise Test 4',
    adresseEntreprise: '101 Rue Test',
    telephoneEntreprise: '55667788',
    numeroFiscal: 'TN556677',
    abonnementActif: true
  });

  const client = new User({
    nom: 'Client Test',
    email: 'test-client@example.com',
    motDePasse: hashedPassword,
    role: 'CLIENT',
    adresse: '202 Rue Client',
    telephone: '99887766',
    contact: 'Client Test',
    cin: '12345678'
  });

  const admin = new User({
    nom: 'Admin Test',
    email: 'test-admin@example.com',
    motDePasse: hashedPassword,
    role: 'ADMIN',
    nomEntreprise: 'Admin Company',
    adresseEntreprise: '303 Rue Admin',
    telephoneEntreprise: '44556677',
    numeroFiscal: 'TN445566'
  });

  await responsableSansAbonnement.save();
  await responsableAbonnementInactif.save();
  await responsableAbonnementExpire.save();
  await responsableAbonnementActif.save();
  await client.save();
  await admin.save();

  console.log('✅ Utilisateurs créés avec succès');

  console.log('\n📋 Création des abonnements...');

  const abonnementInactif = new Abonnement({
    entrepriseId: responsableAbonnementInactif._id,
    responsableId: responsableAbonnementInactif._id,
    dateDebut: new Date(),
    dateFin: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 jours
    duree: '1_AN',
    statut: 'SUSPENDU', // Statut inactif
    fonctionnalitesActivees: {
      nombreUtilisateursMax: 10,
      stockageDocumentsGo: 20,
      modulesActifs: ['factures', 'devis']
    }
  });

  const abonnementExpire = new Abonnement({
    entrepriseId: responsableAbonnementExpire._id,
    responsableId: responsableAbonnementExpire._id,
    dateDebut: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000), // Il y a 60 jours
    dateFin: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Expiré il y a 30 jours
    duree: '1_AN',
    statut: 'EXPIRE',
    fonctionnalitesActivees: {
      nombreUtilisateursMax: 10,
      stockageDocumentsGo: 20,
      modulesActifs: ['factures', 'devis']
    }
  });

  const abonnementActif = new Abonnement({
    entrepriseId: responsableAbonnementActif._id,
    responsableId: responsableAbonnementActif._id,
    dateDebut: new Date(),
    dateFin: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 an
    duree: '1_AN',
    statut: 'ACTIF',
    fonctionnalitesActivees: {
      nombreUtilisateursMax: 10,
      stockageDocumentsGo: 20,
      modulesActifs: ['factures', 'devis']
    }
  });

  await abonnementInactif.save();
  await abonnementExpire.save();
  await abonnementActif.save();

  await User.findByIdAndUpdate(responsableAbonnementInactif._id, { abonnementId: abonnementInactif._id });
  await User.findByIdAndUpdate(responsableAbonnementExpire._id, { abonnementId: abonnementExpire._id });
  await User.findByIdAndUpdate(responsableAbonnementActif._id, { abonnementId: abonnementActif._id });

  console.log('✅ Abonnements créés avec succès');

  return {
    responsableSansAbonnement,
    responsableAbonnementInactif,
    responsableAbonnementExpire,
    responsableAbonnementActif,
    client,
    admin
  };
}

async function testLoginScenarios(users) {
  console.log('\n🧪 Test des scénarios de connexion...');

  const axios = require('axios');
  const baseURL = 'http://localhost:5000/api/auth';

  const testCases = [
    {
      name: 'Responsable sans abonnement',
      email: users.responsableSansAbonnement.email,
      expectedError: 'noSubscription'
    },
    {
      name: 'Responsable avec abonnement inactif',
      email: users.responsableAbonnementInactif.email,
      expectedError: 'subscriptionInactive'
    },
    {
      name: 'Responsable avec abonnement expiré',
      email: users.responsableAbonnementExpire.email,
      expectedError: 'subscriptionExpired'
    },
    {
      name: 'Responsable avec abonnement actif',
      email: users.responsableAbonnementActif.email,
      expectedError: null
    },
    {
      name: 'Client (ne devrait pas être affecté)',
      email: users.client.email,
      expectedError: null
    },
    {
      name: 'Admin (ne devrait pas être affecté)',
      email: users.admin.email,
      expectedError: null
    }
  ];

  for (const testCase of testCases) {
    try {
      console.log(`\n🔍 Test: ${testCase.name}`);
      
      const response = await axios.post(`${baseURL}/login`, {
        email: testCase.email,
        motDePasse: 'password123'
      });

      if (testCase.expectedError) {
        console.log(`❌ ÉCHEC: Connexion réussie alors qu'elle devrait échouer`);
      } else {
        console.log(`✅ SUCCÈS: Connexion réussie comme attendu`);
        console.log(`   Utilisateur: ${response.data.user.nom} (${response.data.user.role})`);
      }
    } catch (error) {
      if (testCase.expectedError) {
        const errorData = error.response?.data;
        if (errorData && errorData[testCase.expectedError]) {
          console.log(`✅ SUCCÈS: Erreur attendue reçue`);
          console.log(`   Message: ${errorData.error}`);
        } else {
          console.log(`❌ ÉCHEC: Erreur inattendue`);
          console.log(`   Attendu: ${testCase.expectedError}`);
          console.log(`   Reçu: ${JSON.stringify(errorData)}`);
        }
      } else {
        console.log(`❌ ÉCHEC: Connexion échouée alors qu'elle devrait réussir`);
        console.log(`   Erreur: ${error.response?.data?.error || error.message}`);
      }
    }
  }
}

async function cleanup() {
  console.log('\n🧹 Nettoyage des données de test...');
  
  await User.deleteMany({ email: { $regex: /test-/ } });
  await Abonnement.deleteMany({});
  
  console.log('✅ Nettoyage terminé');
}

async function main() {
  console.log('🚀 Démarrage des tests de gestion des abonnements');
  
  await connectDB();
  
  try {
    const users = await createTestUsers();
    await testLoginScenarios(users);
  } catch (error) {
    console.error('❌ Erreur lors des tests:', error);
  } finally {
    await cleanup();
    await mongoose.disconnect();
    console.log('\n✅ Tests terminés');
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { main, createTestUsers, testLoginScenarios, cleanup };
