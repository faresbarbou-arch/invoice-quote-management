const mongoose = require('mongoose');
require('dotenv').config();

const UserModel = require('../models/UserModel');
const ClientModel = require('../models/ClientModel');
const ProduitModel = require('../models/ProduitModel');
const DevisModel = require('../models/DevisModel');
const FactureModel = require('../models/FactureModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

const randomChoice = (array) => array[Math.floor(Math.random() * array.length)];
const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomDate = (start, end) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

async function generateFactures() {
  try {
    console.log('🧾 GÉNÉRATION DES FACTURES');
    console.log('==========================');

    const clients = await ClientModel.find({});
    const produits = await ProduitModel.find({});
    const vendeurs = await UserModel.find({ role: 'VENDEUR' });
    const devis = await DevisModel.find({ statut: 'ACCEPTED' });

    console.log('📊 Données disponibles :');
    console.log('  - Clients :', clients.length);
    console.log('  - Produits :', produits.length);
    console.log('  - Vendeurs :', vendeurs.length);
    console.log('  - Devis acceptés :', devis.length);

    if (clients.length === 0 || produits.length === 0 || vendeurs.length === 0) {
      throw new Error('Données insuffisantes pour générer les factures');
    }

    await FactureModel.deleteMany({});
    console.log('🧹 Factures existantes supprimées');

    const facturesData = [];
    const statutsFactures = ['DRAFT', 'SENT', 'PAID', 'CANCELED', 'PARTIALLY_PAID'];
    const modesPaiement = ['VIREMENT_BANCAIRE', 'CHEQUE', 'ESPECES'];

    for (let i = 0; i < 20; i++) {
      const client = randomChoice(clients);
      const vendeur = randomChoice(vendeurs);
      const produit = randomChoice(produits);
      
      const quantite = randomBetween(1, 5);
      const prixUnitaire = produit.prix;
      const montantHT = prixUnitaire * quantite;
      const montantTTC = montantHT * 1.2; // TVA 20%
      const montantTVA = montantTTC - montantHT;
      
      const dateEmission = randomDate(new Date('2024-01-01'), new Date());
      const statut = randomChoice(statutsFactures);
      
      const facture = {
        numero: 'FAC-2024-' + String(i + 1).padStart(4, '0'),
        clientId: client._id,
        vendeurId: vendeur._id,
        dateEmission: dateEmission,
        lignes: [{
          produit: produit._id,
          description: produit.nom,
          quantite: quantite,
          prixUnitaire: prixUnitaire,
          montantHT: montantHT,
          montantTTC: montantTTC
        }],
        statut: statut,
        total: montantTTC,
        totalHT: montantHT,
        montantTVA: montantTVA,
        tauxTVA: 20,
        notes: 'Facture générée automatiquement pour test'
      };

      if (statut === 'PAID') {
        facture.paiement = {
          datePaiement: randomDate(dateEmission, new Date()),
          modePaiement: randomChoice(modesPaiement),
          reference: 'REF-' + String(Date.now() + i).slice(-6),
          montantPaye: montantTTC
        };
      } else if (statut === 'PARTIALLY_PAID') {
        const montantPartiel = montantTTC * (0.3 + Math.random() * 0.4); // 30-70% du total
        facture.paiement = {
          datePaiement: randomDate(dateEmission, new Date()),
          modePaiement: randomChoice(modesPaiement),
          reference: 'REF-' + String(Date.now() + i).slice(-6),
          montantPaye: Math.round(montantPartiel * 100) / 100
        };
      } else if (statut === 'CANCELED') {
        facture.dateRefus = randomDate(dateEmission, new Date());
        facture.reponseClient = {
          date: facture.dateRefus,
          commentaires: 'Facture annulée',
          motifRefus: randomChoice([
            'Erreur de facturation',
            'Commande annulée',
            'Produit non conforme',
            'Erreur administrative'
          ])
        };
      } else if (statut === 'ACCEPTED') {
        facture.dateAcceptation = randomDate(dateEmission, new Date());
      }

      if (devis.length > 0 && Math.random() < 0.5) {
        const devisLie = randomChoice(devis);
        facture.devisId = devisLie._id;
      }

      facturesData.push(facture);
    }

    const facturesInserted = await FactureModel.insertMany(facturesData);
    console.log('✅ ' + facturesInserted.length + ' factures insérées');

    const statsFactures = {};
    facturesInserted.forEach(f => {
      statsFactures[f.statut] = (statsFactures[f.statut] || 0) + 1;
    });

    console.log('\n📈 STATISTIQUES DES FACTURES :');
    Object.entries(statsFactures).forEach(([statut, count]) => {
      console.log(`  - ${statut}: ${count} factures`);
    });

    const totalMontant = facturesInserted.reduce((sum, f) => sum + f.total, 0);
    const totalPaye = facturesInserted
      .filter(f => f.paiement && f.paiement.montantPaye)
      .reduce((sum, f) => sum + f.paiement.montantPaye, 0);

    console.log('\n💰 MONTANTS :');
    console.log(`  - Total facturé: ${Math.round(totalMontant * 100) / 100}€`);
    console.log(`  - Total payé: ${Math.round(totalPaye * 100) / 100}€`);
    console.log(`  - En attente: ${Math.round((totalMontant - totalPaye) * 100) / 100}€`);

    console.log('\n🎉 Génération des factures terminée avec succès !');

  } catch (error) {
    console.error('❌ Erreur lors de la génération des factures :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  generateFactures();
}

module.exports = { generateFactures };
