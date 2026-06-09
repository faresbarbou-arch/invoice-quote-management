const mongoose = require('mongoose');
require('dotenv').config();

const UserModel = require('../models/UserModel');
const ClientModel = require('../models/ClientModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

const generateCIN = (index) => {
  return String(12345678 + index).padStart(8, '0');
};

const clients = [
  {
    nom: "Carrefour France",
    email: "achats@carrefour.fr",
    telephone: "01.41.04.26.00",
    contact: "Marie Dupont - Responsable Achats",
    cin: generateCIN(1),
    adresse: "93 Avenue de Paris, Boulogne-Billancourt, 92100, France",
    actif: true,
    vendeurIndex: 2
  },
  {
    nom: "Orange Business Services",
    email: "partenaires@orange-business.com",
    telephone: "01.44.44.22.22",
    contact: "Jean Martin - Directeur Partenariats",
    cin: generateCIN(2),
    adresse: "78 Rue Olivier de Serres, Paris, 75015, France",
    actif: true,
    vendeurIndex: 3
  },
  {
    nom: "Renault Group",
    email: "procurement@renault.com",
    telephone: "01.76.84.04.04",
    contact: "Sophie Leroy - Achats IT",
    cin: generateCIN(3),
    adresse: "13-15 Quai Alphonse Le Gallo, Boulogne-Billancourt, 92100, France",
    actif: true,
    vendeurIndex: 4
  },
  {
    nom: "BNP Paribas",
    email: "achats.generaux@bnpparibas.com",
    telephone: "01.40.14.45.46",
    contact: "Pierre Dubois - Achats Généraux",
    cin: generateCIN(4),
    adresse: "16 Boulevard des Italiens, Paris, 75009, France",
    actif: true,
    vendeurIndex: 5
  },
  {
    nom: "Airbus Defence and Space",
    email: "suppliers@airbus.com",
    telephone: "05.62.11.12.13",
    contact: "Marie Rousseau - Supply Chain",
    cin: generateCIN(5),
    adresse: "31 Rue des Cosmonautes, Toulouse, 31400, France",
    actif: true,
    vendeurIndex: 6
  },
  {
    nom: "Société Générale",
    email: "achats@socgen.com",
    telephone: "01.42.14.20.00",
    contact: "Antoine Bernard - Procurement",
    cin: generateCIN(6),
    adresse: "29 Boulevard Haussmann, Paris, 75009, France",
    actif: true,
    vendeurIndex: 7
  },
  {
    nom: "Thales Group",
    email: "purchasing@thalesgroup.com",
    telephone: "01.57.77.80.00",
    contact: "Camille Petit - Purchasing Manager",
    cin: generateCIN(7),
    adresse: "Tour Carpe Diem, Place des Corolles, Courbevoie, 92400, France",
    actif: true,
    vendeurIndex: 2
  },
  {
    nom: "L'Oréal Paris",
    email: "achats@loreal.com",
    telephone: "01.47.56.70.00",
    contact: "Thomas Girard - Achats IT",
    cin: generateCIN(8),
    adresse: "14 Rue Royale, Paris, 75008, France",
    actif: true,
    vendeurIndex: 3
  },
  {
    nom: "Schneider Electric",
    email: "suppliers@schneider-electric.com",
    telephone: "01.41.29.70.00",
    contact: "Julie Moreau - Supplier Relations",
    cin: generateCIN(9),
    adresse: "35 Rue Joseph Monier, Rueil-Malmaison, 92500, France",
    actif: true,
    vendeurIndex: 4
  },
  {
    nom: "Capgemini",
    email: "procurement@capgemini.com",
    telephone: "01.47.54.50.00",
    contact: "Nicolas Laurent - IT Procurement",
    cin: generateCIN(10),
    adresse: "11 Rue de Tilsitt, Paris, 75017, France",
    actif: true,
    vendeurIndex: 5
  },
  {
    nom: "Auchan Retail",
    email: "achats@auchan.fr",
    telephone: "03.20.81.68.00",
    contact: "Émilie Roux - Achats Équipements",
    cin: generateCIN(11),
    adresse: "40 Avenue de Flandre, Villeneuve-d'Ascq, 59650, France",
    actif: true,
    vendeurIndex: 6
  },
  {
    nom: "Bouygues Construction",
    email: "achats@bouygues-construction.com",
    telephone: "01.30.60.33.00",
    contact: "Maxime Blanc - Achats Techniques",
    cin: generateCIN(12),
    adresse: "1 Avenue Eugène Freyssinet, Guyancourt, 78280, France",
    actif: true,
    vendeurIndex: 7
  },
  {
    nom: "Danone",
    email: "suppliers@danone.com",
    telephone: "01.44.35.20.20",
    contact: "Laura Noir - Supply Chain",
    cin: generateCIN(13),
    adresse: "17 Boulevard Haussmann, Paris, 75009, France",
    actif: true,
    vendeurIndex: 2
  },
  {
    nom: "EDF",
    email: "achats@edf.fr",
    telephone: "01.40.42.22.22",
    contact: "Alexandre Vert - Achats IT",
    cin: generateCIN(14),
    adresse: "22-30 Avenue de Wagram, Paris, 75008, France",
    actif: true,
    vendeurIndex: 3
  },
  {
    nom: "Michelin",
    email: "purchasing@michelin.com",
    telephone: "04.73.32.20.00",
    contact: "Céline Rouge - Purchasing",
    cin: generateCIN(15),
    adresse: "23 Place des Carmes-Déchaux, Clermont-Ferrand, 63000, France",
    actif: true,
    vendeurIndex: 4
  },
  {
    nom: "Jean Dupont",
    email: "jean.dupont@gmail.com",
    telephone: "06.12.34.56.78",
    contact: "Jean Dupont",
    cin: generateCIN(16),
    adresse: "15 Rue de la Paix, Paris, 75001, France",
    actif: true,
    vendeurIndex: 2
  },
  {
    nom: "Marie Lefevre",
    email: "marie.lefevre@outlook.fr",
    telephone: "06.98.76.54.32",
    contact: "Marie Lefevre",
    cin: generateCIN(17),
    adresse: "8 Avenue des Champs, Lyon, 69001, France",
    actif: true,
    vendeurIndex: 3
  },
  {
    nom: "Pierre Martin",
    email: "pierre.martin@yahoo.fr",
    telephone: "06.11.22.33.44",
    contact: "Pierre Martin",
    cin: generateCIN(18),
    adresse: "22 Boulevard Victor Hugo, Marseille, 13001, France",
    actif: true,
    vendeurIndex: 4
  },
  {
    nom: "Sophie Durand",
    email: "sophie.durand@free.fr",
    telephone: "06.55.66.77.88",
    contact: "Sophie Durand",
    cin: generateCIN(19),
    adresse: "5 Place de la République, Toulouse, 31000, France",
    actif: true,
    vendeurIndex: 5
  },
  {
    nom: "Antoine Moreau",
    email: "antoine.moreau@orange.fr",
    telephone: "06.99.88.77.66",
    contact: "Antoine Moreau",
    cin: generateCIN(20),
    adresse: "12 Rue du Commerce, Nice, 06000, France",
    actif: true,
    vendeurIndex: 6
  },
  {
    nom: "Camille Rousseau",
    email: "camille.rousseau@sfr.fr",
    telephone: "06.44.55.66.77",
    contact: "Camille Rousseau",
    cin: generateCIN(21),
    adresse: "18 Avenue de la Liberté, Strasbourg, 67000, France",
    actif: true,
    vendeurIndex: 7
  },
  {
    nom: "Thomas Bernard",
    email: "thomas.bernard@laposte.net",
    telephone: "06.33.44.55.66",
    contact: "Thomas Bernard",
    cin: generateCIN(22),
    adresse: "9 Rue de la Gare, Nantes, 44000, France",
    actif: true,
    vendeurIndex: 2
  },
  {
    nom: "Julie Petit",
    email: "julie.petit@numericable.fr",
    telephone: "06.22.33.44.55",
    contact: "Julie Petit",
    cin: generateCIN(23),
    adresse: "7 Place du Marché, Bordeaux, 33000, France",
    actif: true,
    vendeurIndex: 3
  },
  {
    nom: "Nicolas Leroy",
    email: "nicolas.leroy@bbox.fr",
    telephone: "06.77.88.99.00",
    contact: "Nicolas Leroy",
    cin: generateCIN(24),
    adresse: "14 Rue des Écoles, Lille, 59000, France",
    actif: true,
    vendeurIndex: 4
  },
  {
    nom: "Émilie Girard",
    email: "emilie.girard@alice.fr",
    telephone: "06.66.77.88.99",
    contact: "Émilie Girard",
    cin: generateCIN(25),
    adresse: "3 Boulevard de la Mer, Montpellier, 34000, France",
    actif: true,
    vendeurIndex: 5
  },
  {
    nom: "Maxime Roux",
    email: "maxime.roux@club-internet.fr",
    telephone: "06.55.44.33.22",
    contact: "Maxime Roux",
    cin: generateCIN(26),
    adresse: "11 Avenue Jean Jaurès, Rennes, 35000, France",
    actif: true,
    vendeurIndex: 6
  },
  {
    nom: "Laura Blanc",
    email: "laura.blanc@neuf.fr",
    telephone: "06.44.33.22.11",
    contact: "Laura Blanc",
    cin: generateCIN(27),
    adresse: "6 Rue de l'Église, Reims, 51100, France",
    actif: true,
    vendeurIndex: 7
  },
  {
    nom: "Alexandre Noir",
    email: "alexandre.noir@cegetel.net",
    telephone: "06.33.22.11.00",
    contact: "Alexandre Noir",
    cin: generateCIN(28),
    adresse: "20 Place de l'Hôtel de Ville, Dijon, 21000, France",
    actif: true,
    vendeurIndex: 2
  },
  {
    nom: "Céline Vert",
    email: "celine.vert@tiscali.fr",
    telephone: "06.22.11.00.99",
    contact: "Céline Vert",
    cin: generateCIN(29),
    adresse: "4 Rue de la Fontaine, Angers, 49000, France",
    actif: true,
    vendeurIndex: 3
  },
  {
    nom: "Julien Rouge",
    email: "julien.rouge@9online.fr",
    telephone: "06.11.00.99.88",
    contact: "Julien Rouge",
    cin: generateCIN(30),
    adresse: "16 Avenue de la Paix, Le Mans, 72000, France",
    actif: true,
    vendeurIndex: 4
  }
];

async function generateClients() {
  try {
    console.log('👤 Génération des clients...');

    const vendeurs = await UserModel.find({ role: 'VENDEUR' });
    console.log('Vendeurs trouvés:', vendeurs.length);

    if (vendeurs.length === 0) {
      throw new Error('Aucun vendeur trouvé. Veuillez d\'abord exécuter generateTestData.js');
    }

    await ClientModel.deleteMany({});
    console.log('🧹 Clients existants supprimés');

    const clientsWithVendeurs = clients.map(client => ({
      ...client,
      vendeurId: vendeurs[client.vendeurIndex % vendeurs.length]._id
    }));

    const clientsInserted = await ClientModel.insertMany(clientsWithVendeurs);
    console.log('✅ ' + clientsInserted.length + ' clients insérés');

    console.log('🎉 Génération des clients terminée !');

  } catch (error) {
    console.error('❌ Erreur lors de la génération des clients :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  generateClients();
}

module.exports = { generateClients };
