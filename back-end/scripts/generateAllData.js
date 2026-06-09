const mongoose = require('mongoose');
require('dotenv').config();

const { generateTestData } = require('./generateTestData');
const { generateDevisFactures } = require('./generateDevisFactures');
const { createClientAccounts } = require('./createClientAccounts');
const { fixClientResponsables } = require('./fixClientResponsables');
const { displayAllAccounts } = require('./displayAllAccounts');

async function generateAllData() {
  try {
    console.log('🚀 GÉNÉRATION COMPLÈTE DES DONNÉES DE TEST');
    console.log('==========================================');
    
    console.log('\n📦 ÉTAPE 1: Génération des données de base...');
    await generateTestData();
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log('\n📋 ÉTAPE 2: Génération des devis et factures...');
    await generateDevisFactures();

    await new Promise(resolve => setTimeout(resolve, 2000));

    console.log('\n👥 ÉTAPE 3: Création des comptes clients...');
    await createClientAccounts();

    await new Promise(resolve => setTimeout(resolve, 1000));

    console.log('\n🔧 ÉTAPE 4: Correction des relations responsables...');
    await fixClientResponsables();

    await new Promise(resolve => setTimeout(resolve, 1000));

    console.log('\n🎉 GÉNÉRATION COMPLÈTE TERMINÉE !');
    console.log('=====================================');
    console.log('✅ Toutes les données de test ont été générées avec succès.');
    console.log('\n📊 DONNÉES GÉNÉRÉES :');
    console.log('  🏢 2 Entreprises (TechSolutions SARL, Innovation Digital SAS)');
    console.log('  💳 2 Abonnements (Premium et Business)');
    console.log('  👥 43 Utilisateurs (2 responsables + 6 vendeurs + 34 clients + 1 admin)');
    console.log('  📦 20 Produits variés (informatique, mobilier, etc.)');
    console.log('  👤 34 Clients avec comptes de connexion (19 entreprises + 15 particuliers)');
    console.log('  🚚 8 Livreurs avec zones de livraison');
    console.log('  📋 15 Devis (différents statuts)');
    console.log('  🧾 20 Factures (différents statuts)');
    console.log('  ✅ 100% des relations vendeur-client-responsable configurées');

    console.log('\n📋 ÉTAPE 5: Affichage du récapitulatif des comptes...');
    await displayAllAccounts();
    
    console.log('\n🎯 PROCHAINES ÉTAPES :');
    console.log('  1. Démarrer le serveur backend: npm start');
    console.log('  2. Démarrer le frontend: npm start');
    console.log('  3. Se connecter avec un des comptes de test');
    console.log('  4. Explorer les données générées');
    
  } catch (error) {
    console.error('❌ Erreur lors de la génération complète :', error);
    process.exit(1);
  }
}

if (require.main === module) {
  generateAllData();
}

module.exports = { generateAllData };
