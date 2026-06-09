const mongoose = require('mongoose');
require('dotenv').config();

const ProduitModel = require('../models/ProduitModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

const produitsVaries = [
  {
    nom: "MacBook Pro 16\" M3 Pro",
    description: "Ordinateur portable professionnel Apple avec puce M3 Pro, 18GB RAM, 512GB SSD",
    prix: 2899.00,
    quantiteStock: 15,
    seuilAlerte: 5,
    categorie: "Informatique",
    type: "Ordinateur portable",
    marque: "Apple",
    reference: "MBP-M3-16-512",
    actif: true
  },
  {
    nom: "Dell XPS 13 Plus",
    description: "Ultrabook Dell avec Intel Core i7, 16GB RAM, 1TB SSD, écran 13.4\" OLED",
    prix: 1899.00,
    quantiteStock: 20,
    seuilAlerte: 5,
    categorie: "Informatique",
    type: "Ordinateur portable",
    marque: "Dell",
    reference: "XPS-13-PLUS-I7",
    actif: true
  },
  {
    nom: "iPhone 15 Pro Max",
    description: "Smartphone Apple 256GB, Titane naturel, appareil photo 48MP",
    prix: 1479.00,
    quantiteStock: 30,
    seuilAlerte: 10,
    categorie: "Téléphonie",
    type: "Smartphone",
    marque: "Apple",
    reference: "IP15-PM-256-TN",
    actif: true
  },
  {
    nom: "Samsung Galaxy S24 Ultra",
    description: "Smartphone Samsung 512GB, S Pen inclus, écran 6.8\" Dynamic AMOLED",
    prix: 1419.00,
    quantiteStock: 25,
    seuilAlerte: 8,
    categorie: "Téléphonie",
    type: "Smartphone",
    marque: "Samsung",
    reference: "SGS24U-512-BK",
    actif: true
  },
  {
    nom: "iPad Pro 12.9\" M2",
    description: "Tablette Apple avec puce M2, 128GB, Wi-Fi + Cellular, Apple Pencil compatible",
    prix: 1219.00,
    quantiteStock: 18,
    seuilAlerte: 6,
    categorie: "Informatique",
    type: "Tablette",
    marque: "Apple",
    reference: "IPP-M2-129-128C",
    actif: true
  },

  {
    nom: "Chaise ergonomique Herman Miller Aeron",
    description: "Chaise de bureau ergonomique, support lombaire, accoudoirs réglables",
    prix: 1395.00,
    quantiteStock: 12,
    seuilAlerte: 3,
    categorie: "Mobilier",
    type: "Chaise de bureau",
    marque: "Herman Miller",
    reference: "HM-AERON-B",
    actif: true
  },
  {
    nom: "Bureau assis-debout électrique",
    description: "Bureau réglable en hauteur 120x80cm, plateau en chêne, moteur silencieux",
    prix: 899.00,
    quantiteStock: 8,
    seuilAlerte: 2,
    categorie: "Mobilier",
    type: "Bureau",
    marque: "FlexiSpot",
    reference: "FS-E7-120-OAK",
    actif: true
  },
  {
    nom: "Armoire de rangement modulaire",
    description: "Armoire 4 portes, 180x80x40cm, finition blanc mat, serrure intégrée",
    prix: 549.00,
    quantiteStock: 6,
    seuilAlerte: 2,
    categorie: "Mobilier",
    type: "Rangement",
    marque: "IKEA Business",
    reference: "IB-ARM-180-WH",
    actif: true
  },

  {
    nom: "Casque Sony WH-1000XM5",
    description: "Casque sans fil à réduction de bruit active, autonomie 30h, Hi-Res Audio",
    prix: 399.00,
    quantiteStock: 35,
    seuilAlerte: 10,
    categorie: "Audio",
    type: "Casque",
    marque: "Sony",
    reference: "WH1000XM5-B",
    actif: true
  },
  {
    nom: "Enceinte Bluetooth JBL Charge 5",
    description: "Enceinte portable étanche IP67, autonomie 20h, fonction powerbank",
    prix: 179.00,
    quantiteStock: 40,
    seuilAlerte: 15,
    categorie: "Audio",
    type: "Enceinte",
    marque: "JBL",
    reference: "CHARGE5-BLU",
    actif: true
  },
  {
    nom: "Webcam Logitech Brio 4K",
    description: "Webcam 4K Ultra HD, autofocus, correction d'éclairage automatique",
    prix: 199.00,
    quantiteStock: 25,
    seuilAlerte: 8,
    categorie: "Informatique",
    type: "Périphérique",
    marque: "Logitech",
    reference: "BRIO-4K-BK",
    actif: true
  },

  {
    nom: "Machine à café Nespresso Vertuo Next",
    description: "Machine à café automatique, système Centrifusion, 5 tailles de tasses",
    prix: 199.00,
    quantiteStock: 20,
    seuilAlerte: 5,
    categorie: "Électroménager",
    type: "Machine à café",
    marque: "Nespresso",
    reference: "VERTUO-NEXT-GR",
    actif: true
  },
  {
    nom: "Réfrigérateur Samsung Family Hub",
    description: "Réfrigérateur connecté 617L, écran tactile 21.5\", Wi-Fi, caméras intégrées",
    prix: 2899.00,
    quantiteStock: 5,
    seuilAlerte: 1,
    categorie: "Électroménager",
    type: "Réfrigérateur",
    marque: "Samsung",
    reference: "RF65A967FSR",
    actif: true
  },
  {
    nom: "Aspirateur robot Roomba j7+",
    description: "Aspirateur robot intelligent, vidange automatique, évitement d'obstacles",
    prix: 899.00,
    quantiteStock: 15,
    seuilAlerte: 4,
    categorie: "Électroménager",
    type: "Aspirateur",
    marque: "iRobot",
    reference: "ROOMBA-J7PLUS",
    actif: true
  },

  {
    nom: "Costume Hugo Boss Regular Fit",
    description: "Costume 2 pièces en laine vierge, coupe regular, couleur navy",
    prix: 599.00,
    quantiteStock: 12,
    seuilAlerte: 3,
    categorie: "Vêtements",
    type: "Costume",
    marque: "Hugo Boss",
    reference: "HB-REG-NAVY-52",
    actif: true
  },
  {
    nom: "Sneakers Nike Air Max 270",
    description: "Baskets lifestyle avec amorti Air Max, mesh respirant, semelle en mousse",
    prix: 149.00,
    quantiteStock: 30,
    seuilAlerte: 10,
    categorie: "Chaussures",
    type: "Baskets",
    marque: "Nike",
    reference: "AM270-BLK-42",
    actif: true
  },

  {
    nom: "Vélo électrique Specialized Turbo Vado",
    description: "Vélo électrique urbain, moteur Turbo, autonomie 120km, cadre aluminium",
    prix: 2799.00,
    quantiteStock: 8,
    seuilAlerte: 2,
    categorie: "Sport",
    type: "Vélo électrique",
    marque: "Specialized",
    reference: "TURBO-VADO-L",
    actif: true
  },
  {
    nom: "Tapis de course NordicTrack Commercial",
    description: "Tapis de course pliable, écran tactile 22\", inclinaison -3% à +15%",
    prix: 1999.00,
    quantiteStock: 6,
    seuilAlerte: 2,
    categorie: "Sport",
    type: "Équipement fitness",
    marque: "NordicTrack",
    reference: "NT-COMM-2950",
    actif: true
  },

  {
    nom: "Tondeuse robot Husqvarna Automower",
    description: "Tondeuse robot pour pelouses jusqu'à 600m², GPS, application mobile",
    prix: 1299.00,
    quantiteStock: 10,
    seuilAlerte: 3,
    categorie: "Jardin",
    type: "Tondeuse robot",
    marque: "Husqvarna",
    reference: "AUTO-315X",
    actif: true
  },
  {
    nom: "Barbecue Weber Genesis II E-335",
    description: "Barbecue à gaz 3 brûleurs, grilles en fonte, thermomètre intégré",
    prix: 899.00,
    quantiteStock: 7,
    seuilAlerte: 2,
    categorie: "Jardin",
    type: "Barbecue",
    marque: "Weber",
    reference: "GENESIS-E335-BK",
    actif: true
  },

  {
    nom: "Kindle Oasis 32GB",
    description: "Liseuse premium avec éclairage adaptatif, étanche, écran 7 pouces",
    prix: 289.00,
    quantiteStock: 25,
    seuilAlerte: 8,
    categorie: "Électronique",
    type: "Liseuse",
    marque: "Amazon",
    reference: "KINDLE-OASIS-32",
    actif: true
  }
];

async function generateVariedProducts() {
  try {
    console.log('📦 GÉNÉRATION DE PRODUITS VARIÉS');
    console.log('================================');

    await ProduitModel.deleteMany({});
    console.log('🧹 Anciens produits supprimés');

    const produitsInserted = await ProduitModel.insertMany(produitsVaries);
    console.log('✅ ' + produitsInserted.length + ' produits variés insérés');

    const categories = {};
    produitsInserted.forEach(p => {
      categories[p.categorie] = (categories[p.categorie] || 0) + 1;
    });

    console.log('\n📊 RÉPARTITION PAR CATÉGORIE :');
    Object.entries(categories).forEach(([cat, count]) => {
      console.log(`  - ${cat}: ${count} produits`);
    });

    const types = {};
    produitsInserted.forEach(p => {
      types[p.type] = (types[p.type] || 0) + 1;
    });

    console.log('\n🏷️ RÉPARTITION PAR TYPE :');
    Object.entries(types).forEach(([type, count]) => {
      console.log(`  - ${type}: ${count} produits`);
    });

    const valeurTotale = produitsInserted.reduce((sum, p) => sum + (p.prix * p.quantiteStock), 0);
    console.log('\n💰 VALEUR TOTALE DU STOCK : ' + valeurTotale.toLocaleString('fr-FR') + ' €');

    console.log('\n🎉 Génération des produits variés terminée !');

  } catch (error) {
    console.error('❌ Erreur lors de la génération des produits :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  generateVariedProducts();
}

module.exports = { generateVariedProducts };
