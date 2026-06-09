const mongoose = require('mongoose');
require('../connectdb.js');

const User = require('../models/UserModel');
const Client = require('../models/ClientModel');

async function verifyClientRelations() {
  try {
    console.log('🔍 VÉRIFICATION DES RELATIONS CLIENTS-VENDEURS-RESPONSABLES');
    console.log('=========================================================\n');

    const clientUsers = await User.find({ role: 'CLIENT' })
      .populate('vendeurId', 'nom email role')
      .populate('responsables', 'nom email role')
      .populate('clientId', 'nom email');

    console.log(`👥 ${clientUsers.length} comptes clients trouvés\n`);

    let correctRelations = 0;
    let missingVendeur = 0;
    let missingResponsables = 0;
    let missingClientRef = 0;

    console.log('📋 DÉTAIL DES RELATIONS :\n');

    for (const clientUser of clientUsers) {
      console.log(`🔸 ${clientUser.nom} (${clientUser.email})`);
      
      if (clientUser.vendeurId) {
        console.log(`   👨‍💼 Vendeur: ${clientUser.vendeurId.nom} (${clientUser.vendeurId.email})`);
      } else {
        console.log(`   ❌ Vendeur: NON ASSIGNÉ`);
        missingVendeur++;
      }

      if (clientUser.responsables && clientUser.responsables.length > 0) {
        const responsableNames = clientUser.responsables.map(r => r.nom).join(', ');
        console.log(`   🏢 Responsables: ${responsableNames}`);
      } else {
        console.log(`   ❌ Responsables: NON ASSIGNÉS`);
        missingResponsables++;
      }

      if (clientUser.clientId) {
        console.log(`   📄 Référence Client: ${clientUser.clientId.nom}`);
      } else {
        console.log(`   ❌ Référence Client: MANQUANTE`);
        missingClientRef++;
      }

      if (clientUser.vendeurId && clientUser.responsables.length > 0 && clientUser.clientId) {
        correctRelations++;
        console.log(`   ✅ Relations complètes`);
      } else {
        console.log(`   ⚠️  Relations incomplètes`);
      }
      
      console.log('');
    }

    const allClients = await Client.find({}).populate('vendeurId', 'nom').populate('responsables', 'nom');
    const clientsWithoutAccounts = [];

    for (const client of allClients) {
      const hasUserAccount = await User.findOne({ clientId: client._id });
      if (!hasUserAccount) {
        clientsWithoutAccounts.push(client);
      }
    }

    console.log('📊 STATISTIQUES DES RELATIONS :');
    console.log('===============================');
    console.log(`✅ Relations complètes: ${correctRelations}/${clientUsers.length}`);
    console.log(`❌ Vendeurs manquants: ${missingVendeur}`);
    console.log(`❌ Responsables manquants: ${missingResponsables}`);
    console.log(`❌ Références clients manquantes: ${missingClientRef}`);
    console.log(`⚠️  Clients sans compte utilisateur: ${clientsWithoutAccounts.length}\n`);

    if (clientsWithoutAccounts.length > 0) {
      console.log('📋 CLIENTS SANS COMPTE UTILISATEUR :');
      clientsWithoutAccounts.forEach(client => {
        console.log(`   - ${client.nom} (${client.email})`);
      });
      console.log('');
    }

    console.log('🔄 VÉRIFICATION COHÉRENCE INVERSE :');
    console.log('==================================');
    
    let coherenceIssues = 0;
    for (const clientUser of clientUsers) {
      if (clientUser.clientId) {
        const clientDoc = await Client.findById(clientUser.clientId._id);
        if (!clientDoc.userId || !clientDoc.userId.equals(clientUser._id)) {
          console.log(`❌ Incohérence: ${clientUser.nom} - référence inverse manquante`);
          coherenceIssues++;
        }
      }
    }

    if (coherenceIssues === 0) {
      console.log('✅ Toutes les références inverses sont cohérentes');
    } else {
      console.log(`❌ ${coherenceIssues} incohérences de références inverses trouvées`);
    }

    console.log('\n🎯 RÉSUMÉ FINAL :');
    console.log('================');
    
    const successRate = (correctRelations / clientUsers.length * 100).toFixed(1);
    console.log(`📊 Taux de relations complètes: ${successRate}%`);
    
    if (correctRelations === clientUsers.length && coherenceIssues === 0 && clientsWithoutAccounts.length === 0) {
      console.log('🎉 TOUTES LES RELATIONS SONT PARFAITEMENT CONFIGURÉES !');
    } else {
      console.log('⚠️  Quelques ajustements sont nécessaires');
      
      if (missingVendeur > 0 || missingResponsables > 0 || missingClientRef > 0) {
        console.log('\n💡 ACTIONS RECOMMANDÉES :');
        console.log('- Exécuter le script de création des comptes clients');
        console.log('- Vérifier les assignations vendeurs/responsables');
        console.log('- Corriger les références manquantes');
      }
    }

    console.log('\n🔐 EXEMPLES DE CONNEXION CLIENT :');
    console.log('=================================');
    
    const sampleClients = clientUsers.slice(0, 5);
    sampleClients.forEach((client, index) => {
      console.log(`${index + 1}. ${client.nom}`);
      console.log(`   📧 Email: ${client.email}`);
      console.log(`   🔑 Mot de passe: client123`);
      console.log(`   👨‍💼 Vendeur: ${client.vendeurId ? client.vendeurId.nom : 'Non assigné'}`);
      console.log('');
    });

    process.exit(0);

  } catch (error) {
    console.error('❌ Erreur lors de la vérification:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  verifyClientRelations();
}

module.exports = { verifyClientRelations };
