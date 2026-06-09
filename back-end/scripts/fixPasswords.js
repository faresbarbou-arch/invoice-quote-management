const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const UserModel = require('../models/UserModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

async function fixPasswords() {
  try {
    console.log('🔐 VÉRIFICATION ET CORRECTION DES MOTS DE PASSE');
    console.log('===============================================');

    const users = await UserModel.find({});
    console.log('👥 Utilisateurs trouvés :', users.length);

    if (users.length === 0) {
      throw new Error('Aucun utilisateur trouvé');
    }

    console.log('\n📋 UTILISATEURS EXISTANTS :');
    users.forEach(user => {
      console.log(`  - ${user.nom} (${user.email}) - ${user.role}`);
    });

    const testUser = users.find(u => u.email === 'martin.dubois@techsolutions.fr');
    if (testUser) {
      console.log('\n🧪 TEST DU MOT DE PASSE ACTUEL...');
      const isValidCurrent = await bcrypt.compare('password123', testUser.motDePasse);
      console.log('Mot de passe actuel valide :', isValidCurrent);
      
      if (!isValidCurrent) {
        console.log('❌ Le mot de passe actuel ne fonctionne pas, correction nécessaire');
        
        console.log('\n🔧 CORRECTION DES MOTS DE PASSE...');
        
        for (const user of users) {
          const newHashedPassword = await bcrypt.hash('password123', 10);
          await UserModel.findByIdAndUpdate(user._id, {
            motDePasse: newHashedPassword
          });
          console.log(`✅ Mot de passe corrigé pour ${user.nom}`);
        }
        
        console.log('\n✅ VÉRIFICATION APRÈS CORRECTION...');
        const updatedUser = await UserModel.findOne({ email: 'martin.dubois@techsolutions.fr' });
        const isValidAfter = await bcrypt.compare('password123', updatedUser.motDePasse);
        console.log('Mot de passe après correction :', isValidAfter);
        
      } else {
        console.log('✅ Les mots de passe sont déjà corrects');
      }
    }

    const adminExists = await UserModel.findOne({ email: 'admin@test.com' });
    if (!adminExists) {
      console.log('\n👤 CRÉATION D\'UN UTILISATEUR ADMIN DE TEST...');
      const adminPassword = await bcrypt.hash('admin123', 10);
      
      const adminUser = new UserModel({
        nom: 'Admin Test',
        email: 'admin@test.com',
        motDePasse: adminPassword,
        role: 'RESPONSABLE',
        telephone: '06.00.00.00.00',
        adresse: 'Adresse Admin Test',
        actif: true,
        entreprise: users[0].entreprise // Utiliser la même entreprise que le premier utilisateur
      });
      
      await adminUser.save();
      console.log('✅ Utilisateur admin créé : admin@test.com / admin123');
    }

    console.log('\n🎯 COMPTES DE CONNEXION DISPONIBLES :');
    console.log('=====================================');
    console.log('📧 martin.dubois@techsolutions.fr');
    console.log('🔑 password123');
    console.log('');
    console.log('📧 sophie.laurent@innovation-digital.fr');
    console.log('🔑 password123');
    console.log('');
    console.log('📧 admin@test.com');
    console.log('🔑 admin123');
    console.log('');
    console.log('💡 Tous les autres vendeurs utilisent aussi : password123');

    console.log('\n🔍 CONSEILS DE DÉPANNAGE :');
    console.log('- Vérifiez que vous utilisez le bon email');
    console.log('- Assurez-vous que le mot de passe est exactement : password123');
    console.log('- Vérifiez que le serveur backend est démarré');
    console.log('- Vérifiez la console du navigateur pour les erreurs');

  } catch (error) {
    console.error('❌ Erreur lors de la correction des mots de passe :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  fixPasswords();
}

module.exports = { fixPasswords };
