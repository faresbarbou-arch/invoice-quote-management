const mongoose = require('mongoose');
require('../connectdb.js');

const User = require('../models/UserModel');
const Client = require('../models/ClientModel');

async function fixClientResponsables() {
  try {
    console.log('🔧 CORRECTION DES RELATIONS RESPONSABLES POUR LES CLIENTS');
    console.log('========================================================\n');

    const responsables = await User.find({ role: 'RESPONSABLE' });
    console.log(`👨‍💼 ${responsables.length} responsables trouvés :`);
    responsables.forEach(resp => {
      console.log(`   - ${resp.nom} (${resp.email})`);
    });
    console.log('');

    const vendeurs = await User.find({ role: 'VENDEUR' }).populate('responsables');
    console.log(`👨‍💼 ${vendeurs.length} vendeurs trouvés :`);
    vendeurs.forEach(vendeur => {
      const respNames = vendeur.responsables.map(r => r.nom).join(', ');
      console.log(`   - ${vendeur.nom} → Responsables: ${respNames || 'Aucun'}`);
    });
    console.log('');

    const clientUsers = await User.find({ 
      role: 'CLIENT',
      $or: [
        { responsables: { $exists: false } },
        { responsables: { $size: 0 } }
      ]
    }).populate('vendeurId');

    console.log(`👥 ${clientUsers.length} clients sans responsables trouvés\n`);

    if (clientUsers.length === 0) {
      console.log('✅ Tous les clients ont déjà des responsables assignés !');
      process.exit(0);
    }

    let fixedCount = 0;
    
    for (const clientUser of clientUsers) {
      if (clientUser.vendeurId) {
        const vendeur = await User.findById(clientUser.vendeurId._id).populate('responsables');
        
        if (vendeur && vendeur.responsables && vendeur.responsables.length > 0) {
          clientUser.responsables = vendeur.responsables.map(r => r._id);
          await clientUser.save();

          if (clientUser.clientId) {
            await Client.findByIdAndUpdate(clientUser.clientId, {
              responsables: vendeur.responsables.map(r => r._id)
            });
          }

          console.log(`✅ ${clientUser.nom} → Responsables assignés: ${vendeur.responsables.map(r => r.nom).join(', ')}`);
          fixedCount++;
        } else {
          if (responsables.length > 0) {
            const defaultResponsable = responsables[0]; // Martin Dubois par défaut
            clientUser.responsables = [defaultResponsable._id];
            await clientUser.save();

            if (clientUser.clientId) {
              await Client.findByIdAndUpdate(clientUser.clientId, {
                responsables: [defaultResponsable._id]
              });
            }

            console.log(`✅ ${clientUser.nom} → Responsable par défaut assigné: ${defaultResponsable.nom}`);
            fixedCount++;
          }
        }
      } else {
        if (responsables.length > 0) {
          const defaultResponsable = responsables[0];
          clientUser.responsables = [defaultResponsable._id];
          await clientUser.save();

          if (clientUser.clientId) {
            await Client.findByIdAndUpdate(clientUser.clientId, {
              responsables: [defaultResponsable._id]
            });
          }

          console.log(`✅ ${clientUser.nom} → Responsable par défaut assigné (pas de vendeur): ${defaultResponsable.nom}`);
          fixedCount++;
        }
      }
    }

    console.log('\n🔧 CORRECTION DES VENDEURS SANS RESPONSABLES...');
    
    const vendeursWithoutResp = await User.find({ 
      role: 'VENDEUR',
      $or: [
        { responsables: { $exists: false } },
        { responsables: { $size: 0 } }
      ]
    });

    for (const vendeur of vendeursWithoutResp) {
      let responsablesToAssign = [];
      
      if (vendeur.email.includes('techsolutions')) {
        const martin = responsables.find(r => r.email.includes('martin.dubois'));
        if (martin) responsablesToAssign = [martin._id];
      } else if (vendeur.email.includes('innovation-digital')) {
        const sophie = responsables.find(r => r.email.includes('sophie.laurent'));
        if (sophie) responsablesToAssign = [sophie._id];
      }
      
      if (responsablesToAssign.length === 0 && responsables.length > 0) {
        responsablesToAssign = [responsables[0]._id];
      }

      if (responsablesToAssign.length > 0) {
        vendeur.responsables = responsablesToAssign;
        await vendeur.save();
        
        const respNames = await User.find({ _id: { $in: responsablesToAssign } });
        console.log(`✅ Vendeur ${vendeur.nom} → Responsables assignés: ${respNames.map(r => r.nom).join(', ')}`);
      }
    }

    console.log('\n📊 VÉRIFICATION FINALE...');
    
    const allClientUsers = await User.find({ role: 'CLIENT' })
      .populate('vendeurId', 'nom')
      .populate('responsables', 'nom');

    let completeRelations = 0;
    allClientUsers.forEach(client => {
      if (client.vendeurId && client.responsables && client.responsables.length > 0) {
        completeRelations++;
      }
    });

    console.log('\n🎯 RÉSULTATS :');
    console.log('==============');
    console.log(`✅ Clients corrigés: ${fixedCount}`);
    console.log(`📊 Relations complètes: ${completeRelations}/${allClientUsers.length}`);
    console.log(`📈 Taux de réussite: ${(completeRelations / allClientUsers.length * 100).toFixed(1)}%`);

    if (completeRelations === allClientUsers.length) {
      console.log('\n🎉 TOUTES LES RELATIONS SONT MAINTENANT COMPLÈTES !');
    } else {
      console.log('\n⚠️  Quelques relations nécessitent encore une attention manuelle');
    }

    console.log('\n🔐 ÉCHANTILLON DES RELATIONS CORRIGÉES :');
    console.log('=======================================');
    
    const sampleClients = allClientUsers.slice(0, 5);
    sampleClients.forEach((client, index) => {
      console.log(`${index + 1}. ${client.nom}`);
      console.log(`   👨‍💼 Vendeur: ${client.vendeurId ? client.vendeurId.nom : 'Non assigné'}`);
      console.log(`   🏢 Responsables: ${client.responsables.map(r => r.nom).join(', ') || 'Aucun'}`);
      console.log('');
    });

    process.exit(0);

  } catch (error) {
    console.error('❌ Erreur lors de la correction:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  fixClientResponsables();
}

module.exports = { fixClientResponsables };
