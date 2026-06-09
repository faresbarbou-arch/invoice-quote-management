const mongoose = require('mongoose');
require('../connectdb.js');

const User = require('../models/UserModel');
const Client = require('../models/ClientModel');

async function displayAllAccounts() {
  try {
    console.log('🔐 RÉCAPITULATIF COMPLET DES COMPTES UTILISATEURS');
    console.log('================================================\n');

    const admins = await User.find({ role: 'ADMIN' });
    console.log('👨‍💼 ADMINISTRATEURS :');
    console.log('===================');
    admins.forEach(admin => {
      console.log(`📧 ${admin.email}`);
      console.log(`🔑 Admin123 (pour admin@facturesapp.com) ou admin123 (pour admin@test.com)`);
      console.log(`👤 ${admin.nom} ${admin.prenom || ''}`);
      console.log('');
    });

    const responsables = await User.find({ role: 'RESPONSABLE' });
    console.log('🏢 RESPONSABLES D\'ENTREPRISE :');
    console.log('==============================');
    responsables.forEach(resp => {
      const password = resp.email.includes('test.com') ? '123456' : 'password123';
      console.log(`📧 ${resp.email}`);
      console.log(`🔑 ${password}`);
      console.log(`👤 ${resp.nom} ${resp.prenom || ''}`);
      console.log(`📞 ${resp.telephone || 'N/A'}`);
      console.log('');
    });

    const vendeurs = await User.find({ role: 'VENDEUR' }).populate('responsables', 'nom');
    console.log('👨‍💼 VENDEURS :');
    console.log('==============');
    vendeurs.forEach(vendeur => {
      const password = vendeur.email.includes('test.com') ? '123456' : 'password123';
      const responsableNames = vendeur.responsables.map(r => r.nom).join(', ');
      console.log(`📧 ${vendeur.email}`);
      console.log(`🔑 ${password}`);
      console.log(`👤 ${vendeur.nom} ${vendeur.prenom || ''}`);
      console.log(`🏢 Responsable(s): ${responsableNames}`);
      console.log(`📞 ${vendeur.telephone || 'N/A'}`);
      console.log('');
    });

    const clients = await User.find({ role: 'CLIENT' })
      .populate('vendeurId', 'nom email')
      .populate('responsables', 'nom')
      .sort({ nom: 1 });

    console.log('👥 CLIENTS AVEC COMPTES DE CONNEXION :');
    console.log('=====================================');
    
    const entreprises = clients.filter(c => 
      c.email.includes('@') && 
      !c.email.includes('gmail.com') && 
      !c.email.includes('outlook.fr') && 
      !c.email.includes('yahoo.fr') && 
      !c.email.includes('free.fr') &&
      !c.email.includes('orange.fr') &&
      !c.email.includes('sfr.fr') &&
      !c.email.includes('laposte.net') &&
      !c.email.includes('numericable.fr') &&
      !c.email.includes('bbox.fr') &&
      !c.email.includes('alice.fr') &&
      !c.email.includes('club-internet.fr') &&
      !c.email.includes('neuf.fr') &&
      !c.email.includes('cegetel.net') &&
      !c.email.includes('tiscali.fr') &&
      !c.email.includes('9online.fr')
    );

    const particuliers = clients.filter(c => 
      c.email.includes('gmail.com') || 
      c.email.includes('outlook.fr') || 
      c.email.includes('yahoo.fr') || 
      c.email.includes('free.fr') ||
      c.email.includes('orange.fr') ||
      c.email.includes('sfr.fr') ||
      c.email.includes('laposte.net') ||
      c.email.includes('numericable.fr') ||
      c.email.includes('bbox.fr') ||
      c.email.includes('alice.fr') ||
      c.email.includes('club-internet.fr') ||
      c.email.includes('neuf.fr') ||
      c.email.includes('cegetel.net') ||
      c.email.includes('tiscali.fr') ||
      c.email.includes('9online.fr')
    );

    console.log('\n🏢 GRANDES ENTREPRISES :');
    console.log('========================');
    entreprises.forEach((client, index) => {
      const password = getClientPassword(client.email);
      console.log(`${index + 1}. ${client.nom}`);
      console.log(`   📧 ${client.email}`);
      console.log(`   🔑 ${password}`);
      console.log(`   👨‍💼 Vendeur: ${client.vendeurId ? client.vendeurId.nom : 'Non assigné'}`);
      console.log(`   🏢 Responsable: ${client.responsables.map(r => r.nom).join(', ')}`);
      console.log('');
    });

    console.log('\n👤 CLIENTS PARTICULIERS :');
    console.log('=========================');
    particuliers.forEach((client, index) => {
      console.log(`${index + 1}. ${client.nom}`);
      console.log(`   📧 ${client.email}`);
      console.log(`   🔑 client123`);
      console.log(`   👨‍💼 Vendeur: ${client.vendeurId ? client.vendeurId.nom : 'Non assigné'}`);
      console.log(`   🏢 Responsable: ${client.responsables.map(r => r.nom).join(', ')}`);
      console.log('');
    });

    console.log('\n📊 STATISTIQUES GLOBALES :');
    console.log('==========================');
    console.log(`👨‍💼 Administrateurs: ${admins.length}`);
    console.log(`🏢 Responsables: ${responsables.length}`);
    console.log(`👨‍💼 Vendeurs: ${vendeurs.length}`);
    console.log(`👥 Clients: ${clients.length}`);
    console.log(`   └── Entreprises: ${entreprises.length}`);
    console.log(`   └── Particuliers: ${particuliers.length}`);
    console.log(`📊 Total comptes: ${admins.length + responsables.length + vendeurs.length + clients.length}`);

    console.log('\n🎯 COMPTES RECOMMANDÉS POUR DÉMONSTRATIONS :');
    console.log('============================================');
    
    console.log('\n🔹 CONNEXION RESPONSABLE (Accès complet) :');
    console.log('   📧 martin.dubois@techsolutions.fr');
    console.log('   🔑 password123');
    console.log('   🏢 TechSolutions - Gestion complète');

    console.log('\n🔹 CONNEXION VENDEUR (Accès commercial) :');
    console.log('   📧 pierre.moreau@techsolutions.fr');
    console.log('   🔑 password123');
    console.log('   👥 Clients assignés: Carrefour, Airbus, Auchan, etc.');

    console.log('\n🔹 CONNEXION CLIENT ENTREPRISE (Portail client) :');
    console.log('   📧 achats@carrefour.fr');
    console.log('   🔑 client123');
    console.log('   🛒 Accès aux factures, devis, commandes');

    console.log('\n🔹 CONNEXION CLIENT PARTICULIER :');
    console.log('   📧 jean.dupont@gmail.com');
    console.log('   🔑 client123');
    console.log('   👤 Interface client simplifiée');

    console.log('\n🔹 CONNEXION ADMIN (Gestion système) :');
    console.log('   📧 admin@facturesapp.com');
    console.log('   🔑 Admin123');
    console.log('   ⚙️  Gestion globale du système');

    console.log('\n💡 INSTRUCTIONS DE TEST :');
    console.log('=========================');
    console.log('1. Démarrer le serveur backend: npm start');
    console.log('2. Démarrer le frontend: npm start');
    console.log('3. Utiliser les comptes ci-dessus pour tester');
    console.log('4. Chaque rôle a des permissions différentes');
    console.log('5. Les relations vendeur-client-responsable sont configurées');

    console.log('\n✅ SYSTÈME PRÊT POUR LES DÉMONSTRATIONS !');

    process.exit(0);

  } catch (error) {
    console.error('❌ Erreur lors de l\'affichage des comptes:', error);
    process.exit(1);
  }
}

function getClientPassword(email) {
  if (email.includes('alpha-corp.com')) return 'alpha123';
  if (email.includes('beta-solutions.fr')) return 'beta123';
  if (email.includes('gamma-ind.com')) return 'gamma123';
  if (email.includes('delta-services.fr')) return 'delta123';
  return 'client123';
}

if (require.main === module) {
  displayAllAccounts();
}

module.exports = { displayAllAccounts };
