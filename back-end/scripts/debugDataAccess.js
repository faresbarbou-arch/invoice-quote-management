const mongoose = require('mongoose');
require('dotenv').config();

const UserModel = require('../models/UserModel');
const ClientModel = require('../models/ClientModel');
const ProduitModel = require('../models/ProduitModel');
const DevisModel = require('../models/DevisModel');
const FactureModel = require('../models/FactureModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

async function debugDataAccess() {
  try {
    console.log('🔍 DIAGNOSTIC DES DONNÉES ET ACCÈS');
    console.log('==================================');

    const responsable = await UserModel.findOne({ email: 'martin.dubois@techsolutions.fr' });
    if (!responsable) {
      throw new Error('Responsable non trouvé');
    }

    console.log('👤 UTILISATEUR RESPONSABLE :');
    console.log('  - ID :', responsable._id);
    console.log('  - Nom :', responsable.nom);
    console.log('  - Email :', responsable.email);
    console.log('  - Entreprise ID :', responsable.entreprise);
    console.log('  - Rôle :', responsable.role);

    console.log('\n👥 CLIENTS LIÉS À CETTE ENTREPRISE :');
    
    const vendeursMemeEntreprise = await UserModel.find({ 
      entreprise: responsable.entreprise,
      role: 'VENDEUR'
    });
    
    console.log('  - Vendeurs de l\'entreprise :', vendeursMemeEntreprise.length);
    vendeursMemeEntreprise.forEach(v => {
      console.log(`    * ${v.nom} (${v._id})`);
    });

    const vendeurIds = vendeursMemeEntreprise.map(v => v._id);
    
    const clientsByVendeurId = await ClientModel.find({ vendeurId: { $in: vendeurIds } });
    console.log('  - Clients trouvés par vendeurId :', clientsByVendeurId.length);

    const clientsByVendeur = await ClientModel.find({ vendeur: { $in: vendeurIds } });
    console.log('  - Clients trouvés par vendeur :', clientsByVendeur.length);

    if (clientsByVendeurId.length > 0) {
      console.log('  - Exemples de clients (vendeurId) :');
      clientsByVendeurId.slice(0, 3).forEach(c => {
        console.log(`    * ${c.nom} - VendeurID: ${c.vendeurId}`);
      });
    }

    if (clientsByVendeur.length > 0) {
      console.log('  - Exemples de clients (vendeur) :');
      clientsByVendeur.slice(0, 3).forEach(c => {
        console.log(`    * ${c.nom} - Vendeur: ${c.vendeur}`);
      });
    }

    console.log('\n📋 DEVIS :');
    const devisByVendeurId = await DevisModel.find({ vendeurId: { $in: vendeurIds } });
    const devisByVendeur = await DevisModel.find({ vendeur: { $in: vendeurIds } });
    
    console.log('  - Devis trouvés par vendeurId :', devisByVendeurId.length);
    console.log('  - Devis trouvés par vendeur :', devisByVendeur.length);

    console.log('\n🧾 FACTURES :');
    const facturesByVendeurId = await FactureModel.find({ vendeurId: { $in: vendeurIds } });
    const facturesByVendeur = await FactureModel.find({ vendeur: { $in: vendeurIds } });
    
    console.log('  - Factures trouvées par vendeurId :', facturesByVendeurId.length);
    console.log('  - Factures trouvées par vendeur :', facturesByVendeur.length);

    console.log('\n📦 PRODUITS :');
    const produits = await ProduitModel.find({});
    console.log('  - Total produits :', produits.length);

    console.log('\n🔧 DIAGNOSTIC ET CORRECTIONS :');
    
    if (clientsByVendeurId.length === 0 && clientsByVendeur.length > 0) {
      console.log('❌ Problème détecté : Les clients utilisent le champ "vendeur" au lieu de "vendeurId"');
      console.log('🔧 Correction nécessaire : Migrer les données vers "vendeurId"');
      
      for (const client of clientsByVendeur) {
        if (client.vendeur && !client.vendeurId) {
          await ClientModel.findByIdAndUpdate(client._id, {
            vendeurId: client.vendeur
          });
          console.log(`✅ Client ${client.nom} corrigé`);
        }
      }
    }

    if (devisByVendeurId.length === 0 && devisByVendeur.length > 0) {
      console.log('❌ Problème détecté : Les devis utilisent le champ "vendeur" au lieu de "vendeurId"');
      console.log('🔧 Correction nécessaire : Migrer les données vers "vendeurId"');
      
      for (const devis of devisByVendeur) {
        if (devis.vendeur && !devis.vendeurId) {
          await DevisModel.findByIdAndUpdate(devis._id, {
            vendeurId: devis.vendeur
          });
          console.log(`✅ Devis ${devis.numéro} corrigé`);
        }
      }
    }

    if (facturesByVendeurId.length === 0 && facturesByVendeur.length > 0) {
      console.log('❌ Problème détecté : Les factures utilisent le champ "vendeur" au lieu de "vendeurId"');
      console.log('🔧 Correction nécessaire : Migrer les données vers "vendeurId"');
      
      for (const facture of facturesByVendeur) {
        if (facture.vendeur && !facture.vendeurId) {
          await FactureModel.findByIdAndUpdate(facture._id, {
            vendeurId: facture.vendeur
          });
          console.log(`✅ Facture ${facture.numero} corrigée`);
        }
      }
    }

    console.log('\n✅ VÉRIFICATION FINALE APRÈS CORRECTIONS :');
    const finalClients = await ClientModel.find({ vendeurId: { $in: vendeurIds } });
    const finalDevis = await DevisModel.find({ vendeurId: { $in: vendeurIds } });
    const finalFactures = await FactureModel.find({ vendeurId: { $in: vendeurIds } });
    
    console.log('  - Clients accessibles :', finalClients.length);
    console.log('  - Devis accessibles :', finalDevis.length);
    console.log('  - Factures accessibles :', finalFactures.length);
    console.log('  - Produits accessibles :', produits.length);

    if (finalClients.length > 0 && finalDevis.length > 0 && finalFactures.length > 0) {
      console.log('\n🎉 SUCCÈS ! Les données devraient maintenant être visibles dans l\'application.');
    } else {
      console.log('\n⚠️  Il reste des problèmes à résoudre.');
    }

  } catch (error) {
    console.error('❌ Erreur lors du diagnostic :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  debugDataAccess();
}

module.exports = { debugDataAccess };
