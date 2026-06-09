const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
require('../connectdb.js');

const User = require('../models/UserModel');
const Client = require('../models/ClientModel');

async function createClientAccounts() {
  try {
    console.log('🔐 CRÉATION DES COMPTES CLIENTS AVEC CONNEXION');
    console.log('===============================================\n');

    const clients = await Client.find({}).populate('vendeurId').populate('responsables');
    console.log(`📋 ${clients.length} clients trouvés dans la base de données\n`);

    if (clients.length === 0) {
      console.log('❌ Aucun client trouvé. Veuillez d\'abord générer les données de test.');
      process.exit(1);
    }

    const clientAccounts = [];
    let createdCount = 0;
    let existingCount = 0;

    for (const client of clients) {
      const existingUser = await User.findOne({ email: client.email });
      
      if (existingUser) {
        console.log(`⚠️  Compte déjà existant pour ${client.nom} (${client.email})`);
        existingCount++;
        continue;
      }

      const basePassword = 'client123'; // Mot de passe par défaut
      const hashedPassword = await bcrypt.hash(basePassword, 10);

      const clientUser = new User({
        nom: client.nom,
        prenom: client.contact ? client.contact.split(' ')[0] : 'Client', // Extraire le prénom du contact
        email: client.email,
        motDePasse: hashedPassword,
        role: 'CLIENT',
        telephone: client.telephone,
        adresse: client.adresse,
        actif: client.actif,
        
        vendeurId: client.vendeurId ? client.vendeurId._id : null,
        responsables: client.responsables.map(resp => resp._id),
        
        clientId: client._id, // Référence vers le document Client
        dateCreation: new Date()
      });

      await clientUser.save();

      await Client.findByIdAndUpdate(client._id, {
        userId: clientUser._id // Ajouter une référence vers le compte utilisateur
      });

      clientAccounts.push({
        nom: client.nom,
        email: client.email,
        motDePasse: basePassword,
        vendeur: client.vendeurId ? client.vendeurId.nom : 'Non assigné',
        responsables: client.responsables.map(resp => resp.nom).join(', ') || 'Aucun'
      });

      createdCount++;
      console.log(`✅ Compte créé pour ${client.nom} (${client.email})`);
    }

    console.log('\n📊 RÉSUMÉ DE LA CRÉATION :');
    console.log(`✅ Comptes créés : ${createdCount}`);
    console.log(`⚠️  Comptes existants : ${existingCount}`);
    console.log(`📋 Total clients : ${clients.length}\n`);

    if (clientAccounts.length > 0) {
      console.log('🔐 COMPTES CLIENTS CRÉÉS :');
      console.log('========================\n');
      
      clientAccounts.forEach((account, index) => {
        console.log(`${index + 1}. ${account.nom}`);
        console.log(`   📧 Email: ${account.email}`);
        console.log(`   🔑 Mot de passe: ${account.motDePasse}`);
        console.log(`   👨‍💼 Vendeur: ${account.vendeur}`);
        console.log(`   🏢 Responsables: ${account.responsables}`);
        console.log('');
      });
    }

    console.log('➕ CRÉATION DE CLIENTS SUPPLÉMENTAIRES AVEC COMPTES...\n');
    
    const additionalClients = [
      {
        nom: 'Entreprise Alpha',
        email: 'contact@alpha-corp.com',
        contact: 'Sarah Johnson - Directrice Achats',
        telephone: '01.23.45.67.89',
        adresse: '15 Avenue des Champs, 75008 Paris',
        cin: 'ALPHA123456789',
        motDePasse: 'alpha123'
      },
      {
        nom: 'Beta Solutions',
        email: 'admin@beta-solutions.fr',
        contact: 'Marc Dubois - Responsable Commercial',
        telephone: '04.56.78.90.12',
        adresse: '42 Rue de la Paix, 69001 Lyon',
        cin: 'BETA987654321',
        motDePasse: 'beta123'
      },
      {
        nom: 'Gamma Industries',
        email: 'procurement@gamma-ind.com',
        contact: 'Lisa Martin - Chef de Projet',
        telephone: '05.67.89.01.23',
        adresse: '88 Boulevard Victor Hugo, 31000 Toulouse',
        cin: 'GAMMA456789123',
        motDePasse: 'gamma123'
      },
      {
        nom: 'Delta Services',
        email: 'orders@delta-services.fr',
        contact: 'Pierre Leroy - Gestionnaire',
        telephone: '02.34.56.78.90',
        adresse: '33 Place de la République, 44000 Nantes',
        cin: 'DELTA789123456',
        motDePasse: 'delta123'
      }
    ];

    const vendeurs = await User.find({ role: 'VENDEUR' }).limit(4);
    const responsables = await User.find({ role: 'RESPONSABLE' }).limit(2);

    for (let i = 0; i < additionalClients.length; i++) {
      const clientData = additionalClients[i];
      
      const existingClient = await Client.findOne({ email: clientData.email });
      if (existingClient) {
        console.log(`⚠️  Client ${clientData.nom} existe déjà`);
        continue;
      }

      const assignedVendeur = vendeurs[i % vendeurs.length];
      const assignedResponsable = responsables[i % responsables.length];

      const newClient = new Client({
        nom: clientData.nom,
        email: clientData.email,
        contact: clientData.contact,
        telephone: clientData.telephone,
        adresse: clientData.adresse,
        cin: clientData.cin,
        vendeurId: assignedVendeur._id,
        responsables: [assignedResponsable._id],
        actif: true
      });

      await newClient.save();

      const hashedPassword = await bcrypt.hash(clientData.motDePasse, 10);
      
      const clientUser = new User({
        nom: clientData.nom,
        prenom: clientData.contact.split(' ')[0],
        email: clientData.email,
        motDePasse: hashedPassword,
        role: 'CLIENT',
        telephone: clientData.telephone,
        adresse: clientData.adresse,
        actif: true,
        vendeurId: assignedVendeur._id,
        responsables: [assignedResponsable._id],
        clientId: newClient._id,
        dateCreation: new Date()
      });

      await clientUser.save();

      await Client.findByIdAndUpdate(newClient._id, {
        userId: clientUser._id
      });

      console.log(`✅ Client et compte créés pour ${clientData.nom}`);
      console.log(`   👨‍💼 Assigné à: ${assignedVendeur.nom} (${assignedResponsable.nom})`);
    }

    console.log('\n🎉 CRÉATION DES COMPTES CLIENTS TERMINÉE !');
    
    return await displayClientAccountsSummary();

  } catch (error) {
    console.error('❌ Erreur lors de la création des comptes clients:', error);
    process.exit(1);
  }
}

async function displayClientAccountsSummary() {
  console.log('\n📋 RÉCAPITULATIF DES COMPTES CLIENTS :');
  console.log('=====================================');
  
  const allClientUsers = await User.find({ role: 'CLIENT' })
    .populate('vendeurId', 'nom email')
    .populate('responsables', 'nom email');

  allClientUsers.forEach((user, index) => {
    console.log(`\n${index + 1}. ${user.nom}`);
    console.log(`   📧 Email: ${user.email}`);
    console.log(`   🔑 Mot de passe: client123 (ou spécifique)`);
    console.log(`   👨‍💼 Vendeur: ${user.vendeurId ? user.vendeurId.nom : 'Non assigné'}`);
    console.log(`   🏢 Responsables: ${user.responsables.map(r => r.nom).join(', ') || 'Aucun'}`);
  });

  console.log('\n💡 INSTRUCTIONS DE CONNEXION :');
  console.log('- Les clients peuvent se connecter avec leur email et mot de passe');
  console.log('- Mot de passe par défaut : client123');
  console.log('- Mots de passe spécifiques : alpha123, beta123, gamma123, delta123');

  return allClientUsers;
}

if (require.main === module) {
  createClientAccounts().then(() => process.exit(0));
}

module.exports = { createClientAccounts, displayClientAccountsSummary };
