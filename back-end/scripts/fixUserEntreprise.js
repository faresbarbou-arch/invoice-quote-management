const mongoose = require('mongoose');
require('dotenv').config();

const UserModel = require('../models/UserModel');
const EntrepriseModel = require('../models/EntrepriseModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

async function fixUserEntreprise() {
  try {
    console.log('🔧 CORRECTION DES LIENS ENTREPRISE-UTILISATEUR');
    console.log('==============================================');

    const entreprises = await EntrepriseModel.find({});
    console.log('🏢 Entreprises trouvées :', entreprises.length);
    
    entreprises.forEach(e => {
      console.log(`  - ${e.nom} (ID: ${e._id})`);
    });

    if (entreprises.length === 0) {
      throw new Error('Aucune entreprise trouvée');
    }

    const users = await UserModel.find({});
    console.log('\n👥 Utilisateurs trouvés :', users.length);

    const techSolutions = entreprises.find(e => e.nom.includes('TechSolutions'));
    const innovationDigital = entreprises.find(e => e.nom.includes('Innovation'));

    if (!techSolutions || !innovationDigital) {
      throw new Error('Entreprises TechSolutions ou Innovation Digital non trouvées');
    }

    console.log('\n🔗 ASSIGNATION DES ENTREPRISES :');

    const techSolutionsUsers = [
      'martin.dubois@techsolutions.fr',
      'pierre.moreau@techsolutions.fr',
      'julie.bernard@techsolutions.fr',
      'thomas.petit@techsolutions.fr'
    ];

    const innovationUsers = [
      'sophie.laurent@innovation-digital.fr',
      'marie.rousseau@innovation-digital.fr',
      'antoine.leroy@innovation-digital.fr',
      'camille.girard@innovation-digital.fr'
    ];

    for (const email of techSolutionsUsers) {
      const user = await UserModel.findOne({ email });
      if (user) {
        await UserModel.findByIdAndUpdate(user._id, {
          entreprise: techSolutions._id
        });
        console.log(`✅ ${user.nom} → TechSolutions`);
      }
    }

    for (const email of innovationUsers) {
      const user = await UserModel.findOne({ email });
      if (user) {
        await UserModel.findByIdAndUpdate(user._id, {
          entreprise: innovationDigital._id
        });
        console.log(`✅ ${user.nom} → Innovation Digital`);
      }
    }

    const adminTest = await UserModel.findOne({ email: 'admin@test.com' });
    if (adminTest) {
      await UserModel.findByIdAndUpdate(adminTest._id, {
        entreprise: techSolutions._id
      });
      console.log(`✅ Admin Test → TechSolutions`);
    }

    console.log('\n✅ VÉRIFICATION FINALE :');
    const updatedUsers = await UserModel.find({}).populate('entreprise');
    
    updatedUsers.forEach(user => {
      const entrepriseName = user.entreprise ? user.entreprise.nom : 'AUCUNE';
      console.log(`  - ${user.nom} (${user.email}) → ${entrepriseName}`);
    });

    console.log('\n🎉 CORRECTION TERMINÉE !');
    console.log('📱 Redémarrez l\'application frontend pour voir les changements.');
    console.log('🔄 Ou rafraîchissez la page (F5) si elle est déjà ouverte.');

  } catch (error) {
    console.error('❌ Erreur lors de la correction :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  fixUserEntreprise();
}

module.exports = { fixUserEntreprise };
