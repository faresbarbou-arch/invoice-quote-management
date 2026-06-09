const mongoose = require('mongoose');
require('dotenv').config();

const UserModel = require('../models/UserModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

async function testVendeurs() {
  try {
    console.log('🔍 TEST DES VENDEURS POUR MARTIN DUBOIS');
    console.log('=====================================');

    const martin = await UserModel.findOne({ email: 'martin.dubois@techsolutions.fr' });
    if (!martin) {
      throw new Error('Martin Dubois non trouvé');
    }

    console.log('👤 MARTIN DUBOIS :');
    console.log('  - ID :', martin._id);
    console.log('  - Nom :', martin.nom);
    console.log('  - Email :', martin.email);
    console.log('  - Rôle :', martin.role);
    console.log('  - Entreprise :', martin.entreprise);

    const vendeurs = await UserModel.find({
      role: 'VENDEUR',
      entreprise: martin.entreprise
    });

    console.log('\n👥 VENDEURS DE LA MÊME ENTREPRISE :');
    console.log('  - Nombre trouvé :', vendeurs.length);

    if (vendeurs.length > 0) {
      vendeurs.forEach((vendeur, index) => {
        console.log(`  ${index + 1}. ${vendeur.nom} (${vendeur.email})`);
        console.log(`     - ID : ${vendeur._id}`);
        console.log(`     - Entreprise : ${vendeur.entreprise}`);
        console.log(`     - Actif : ${vendeur.abonnementActif}`);
      });
    } else {
      console.log('  ❌ Aucun vendeur trouvé !');
    }

    console.log('\n🏢 TOUS LES UTILISATEURS AVEC ENTREPRISE :');
    const usersWithEntreprise = await UserModel.find({ 
      entreprise: { $exists: true, $ne: null } 
    });

    usersWithEntreprise.forEach(user => {
      console.log(`  - ${user.nom} (${user.role}) → Entreprise: ${user.entreprise}`);
    });

    console.log('\n🔧 SIMULATION DE L\'API VENDEURS :');
    
    let vendeursAPI = [];
    
    if (martin.role === 'RESPONSABLE') {
      vendeursAPI = await UserModel.find({
        role: 'VENDEUR',
        entreprise: martin.entreprise
      }).select('-motDePasse');
      
      console.log(`  - API trouverait ${vendeursAPI.length} vendeurs`);
    }

    const vendeursEnriches = vendeursAPI.map(vendeur => ({
      _id: vendeur._id,
      nom: vendeur.nom,
      prenom: vendeur.prenom || '',
      email: vendeur.email,
      telephone: vendeur.telephone || '',
      adresse: vendeur.adresse || '',
      dateCreation: vendeur.dateCreation,
      entreprise: vendeur.entreprise,
      actif: vendeur.abonnementActif || true
    }));

    console.log('\n📋 DONNÉES QUI SERAIENT RETOURNÉES PAR L\'API :');
    console.log(JSON.stringify(vendeursEnriches, null, 2));

    console.log('\n✅ Test terminé !');

  } catch (error) {
    console.error('❌ Erreur lors du test :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  testVendeurs();
}

module.exports = { testVendeurs };
