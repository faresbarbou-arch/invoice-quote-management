const mongoose = require('mongoose');
require('dotenv').config();

const UserModel = require('../models/UserModel');
const EntrepriseModel = require('../models/EntrepriseModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

async function fixVendeurAssociation() {
  try {
    console.log('🔧 CORRECTION DE L\'ASSOCIATION VENDEURS-RESPONSABLES');
    console.log('===================================================');

    const entreprises = await EntrepriseModel.find({});
    console.log('🏢 Entreprises trouvées :', entreprises.length);

    if (entreprises.length === 0) {
      throw new Error('Aucune entreprise trouvée');
    }

    const techSolutions = entreprises.find(e => e.nom.includes('TechSolutions'));
    const innovationDigital = entreprises.find(e => e.nom.includes('Innovation'));

    if (!techSolutions || !innovationDigital) {
      throw new Error('Entreprises non trouvées');
    }

    console.log('✅ TechSolutions ID :', techSolutions._id);
    console.log('✅ Innovation Digital ID :', innovationDigital._id);

    const users = await UserModel.find({});
    console.log('\n👥 Utilisateurs trouvés :', users.length);

    const updates = [
      { email: 'martin.dubois@techsolutions.fr', entreprise: techSolutions._id, role: 'RESPONSABLE' },
      { email: 'pierre.moreau@techsolutions.fr', entreprise: techSolutions._id, role: 'VENDEUR' },
      { email: 'julie.bernard@techsolutions.fr', entreprise: techSolutions._id, role: 'VENDEUR' },
      { email: 'thomas.petit@techsolutions.fr', entreprise: techSolutions._id, role: 'VENDEUR' },
      
      { email: 'sophie.laurent@innovation-digital.fr', entreprise: innovationDigital._id, role: 'RESPONSABLE' },
      { email: 'marie.rousseau@innovation-digital.fr', entreprise: innovationDigital._id, role: 'VENDEUR' },
      { email: 'antoine.leroy@innovation-digital.fr', entreprise: innovationDigital._id, role: 'VENDEUR' },
      { email: 'camille.girard@innovation-digital.fr', entreprise: innovationDigital._id, role: 'VENDEUR' }
    ];

    console.log('\n🔗 MISE À JOUR DES ASSOCIATIONS :');

    for (const update of updates) {
      const user = await UserModel.findOne({ email: update.email });
      if (user) {
        await UserModel.findByIdAndUpdate(user._id, {
          entreprise: update.entreprise,
          role: update.role
        });
        const entrepriseName = update.entreprise.equals(techSolutions._id) ? 'TechSolutions' : 'Innovation Digital';
        console.log(`✅ ${user.nom} (${update.role}) → ${entrepriseName}`);
      } else {
        console.log(`❌ Utilisateur non trouvé : ${update.email}`);
      }
    }

    console.log('\n📊 VÉRIFICATION FINALE :');
    
    const techSolutionsUsers = await UserModel.find({ entreprise: techSolutions._id });
    console.log(`\n🏢 TechSolutions (${techSolutionsUsers.length} utilisateurs) :`);
    techSolutionsUsers.forEach(user => {
      console.log(`  - ${user.nom} (${user.email}) - ${user.role}`);
    });

    const innovationUsers = await UserModel.find({ entreprise: innovationDigital._id });
    console.log(`\n🏢 Innovation Digital (${innovationUsers.length} utilisateurs) :`);
    innovationUsers.forEach(user => {
      console.log(`  - ${user.nom} (${user.email}) - ${user.role}`);
    });

    console.log('\n🎯 TEST SPÉCIFIQUE MARTIN DUBOIS :');
    const martin = await UserModel.findOne({ email: 'martin.dubois@techsolutions.fr' });
    if (martin) {
      console.log('✅ Martin trouvé :');
      console.log('  - ID :', martin._id);
      console.log('  - Entreprise :', martin.entreprise);
      console.log('  - Rôle :', martin.role);

      const vendeursTechSolutions = await UserModel.find({
        role: 'VENDEUR',
        entreprise: martin.entreprise
      });
      console.log(`  - Vendeurs associés : ${vendeursTechSolutions.length}`);
      vendeursTechSolutions.forEach(v => {
        console.log(`    * ${v.nom} (${v.email})`);
      });
    }

    console.log('\n🎉 CORRECTION TERMINÉE !');
    console.log('🔄 Redémarrez le serveur backend pour appliquer les changements.');

  } catch (error) {
    console.error('❌ Erreur lors de la correction :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  fixVendeurAssociation();
}

module.exports = { fixVendeurAssociation };
