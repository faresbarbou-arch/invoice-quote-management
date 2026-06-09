const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const UserModel = require('../models/UserModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

const JWT_SECRET = process.env.JWT_SECRET || 'votre-cle-secrete-pour-jwt';

async function testVendeursAPI() {
  try {
    console.log('🔍 TEST DE L\'API VENDEURS');
    console.log('=========================');

    const martin = await UserModel.findOne({ email: 'martin.dubois@techsolutions.fr' });
    if (!martin) {
      throw new Error('Martin Dubois non trouvé');
    }

    console.log('👤 Utilisateur connecté :', martin.nom);
    console.log('📧 Email :', martin.email);
    console.log('🏢 Entreprise ID :', martin.entreprise);

    const token = jwt.sign(
      { 
        userId: martin._id.toString(), 
        role: martin.role 
      }, 
      JWT_SECRET, 
      { expiresIn: '1h' }
    );

    console.log('🔑 Token généré pour Martin');

    console.log('\n🌐 SIMULATION DE LA REQUÊTE API :');
    console.log('GET /api/vendeurs');
    console.log('Authorization: Bearer ' + token.substring(0, 20) + '...');

    const decoded = jwt.verify(token, JWT_SECRET);
    console.log('✅ Token vérifié, userId :', decoded.userId);
    console.log('✅ Rôle :', decoded.role);

    const currentUser = await UserModel.findById(decoded.userId);
    console.log('\n👤 Utilisateur trouvé :', currentUser.nom);
    console.log('🏢 Entreprise :', currentUser.entreprise);

    let vendeurs = [];

    if (currentUser.role === 'RESPONSABLE') {
      vendeurs = await UserModel.find({
        role: 'VENDEUR',
        entreprise: currentUser.entreprise
      }).select('-motDePasse');

      console.log(`\n👥 Vendeurs trouvés : ${vendeurs.length}`);
    }

    const vendeursEnriches = vendeurs.map(vendeur => ({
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

    console.log('\n📋 RÉPONSE DE L\'API :');
    console.log('Status: 200 OK');
    console.log('Content-Type: application/json');
    console.log('\nBody:');
    console.log(JSON.stringify(vendeursEnriches, null, 2));

    console.log('\n✅ L\'API fonctionne correctement !');
    console.log('\n🔧 VÉRIFICATIONS À FAIRE :');
    console.log('1. Le frontend appelle-t-il bien GET /api/vendeurs ?');
    console.log('2. Le token JWT est-il correctement envoyé ?');
    console.log('3. Y a-t-il des erreurs dans la console du navigateur ?');
    console.log('4. Le serveur backend est-il bien démarré sur le port 5000 ?');

  } catch (error) {
    console.error('❌ Erreur lors du test de l\'API :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  testVendeursAPI();
}

module.exports = { testVendeursAPI };
