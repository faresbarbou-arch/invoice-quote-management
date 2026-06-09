const mongoose = require('mongoose');
require('dotenv').config();

const UserModel = require('../models/UserModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

async function fixResponsablesArray() {
  try {
    console.log('🔧 CORRECTION DU TABLEAU RESPONSABLES');
    console.log('====================================');

    const responsables = await UserModel.find({ role: 'RESPONSABLE' });
    console.log('👥 Responsables trouvés :', responsables.length);

    for (const responsable of responsables) {
      console.log(`\n🏢 Traitement de ${responsable.nom} (${responsable.email})`);
      console.log('   Entreprise :', responsable.entreprise);

      const vendeurs = await UserModel.find({
        role: 'VENDEUR',
        entreprise: responsable.entreprise
      });

      console.log(`   Vendeurs trouvés : ${vendeurs.length}`);

      for (const vendeur of vendeurs) {
        console.log(`   📝 Mise à jour de ${vendeur.nom}`);
        
        const responsableExists = vendeur.responsables.some(
          respId => respId.toString() === responsable._id.toString()
        );

        if (!responsableExists) {
          await UserModel.findByIdAndUpdate(vendeur._id, {
            $addToSet: { responsables: responsable._id }
          });
          console.log(`   ✅ ${responsable.nom} ajouté aux responsables de ${vendeur.nom}`);
        } else {
          console.log(`   ℹ️  ${responsable.nom} déjà dans les responsables de ${vendeur.nom}`);
        }
      }
    }

    console.log('\n📊 VÉRIFICATION FINALE :');
    
    const martin = await UserModel.findOne({ email: 'martin.dubois@techsolutions.fr' });
    const vendeursMartin = await UserModel.find({
      role: 'VENDEUR',
      responsables: { $in: [martin._id] }
    });

    console.log(`\n🎯 Martin Dubois a maintenant ${vendeursMartin.length} vendeurs associés :`);
    vendeursMartin.forEach(vendeur => {
      console.log(`   - ${vendeur.nom} (${vendeur.email})`);
    });

    const sophie = await UserModel.findOne({ email: 'sophie.laurent@innovation-digital.fr' });
    if (sophie) {
      const vendeursSophie = await UserModel.find({
        role: 'VENDEUR',
        responsables: { $in: [sophie._id] }
      });

      console.log(`\n🎯 Sophie Laurent a maintenant ${vendeursSophie.length} vendeurs associés :`);
      vendeursSophie.forEach(vendeur => {
        console.log(`   - ${vendeur.nom} (${vendeur.email})`);
      });
    }

    console.log('\n🎉 CORRECTION TERMINÉE !');
    console.log('🔄 Rafraîchissez la page web pour voir les vendeurs apparaître.');

  } catch (error) {
    console.error('❌ Erreur lors de la correction :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  fixResponsablesArray();
}

module.exports = { fixResponsablesArray };
