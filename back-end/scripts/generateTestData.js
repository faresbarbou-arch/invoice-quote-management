const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const UserModel = require('../models/UserModel');
const ClientModel = require('../models/ClientModel');
const ProduitModel = require('../models/ProduitModel');
const DevisModel = require('../models/DevisModel');
const FactureModel = require('../models/FactureModel');
const LivreurModel = require('../models/LivreurModel');
const EntrepriseModel = require('../models/EntrepriseModel');
const AbonnementModel = require('../models/AbonnementModel');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gestion_factures');

const randomDate = (start, end) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const produits = [
  {
    nom: "MacBook Pro 16 pouces",
    description: "Ordinateur portable Apple avec processeur M2 Pro, 16GB RAM, 512GB SSD",
    prix: 2899.00,
    categorie: "Informatique",
    stock: 15,
    seuil_alerte: 5,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "iPhone 15 Pro",
    description: "Smartphone Apple dernière génération, 256GB, Titane naturel",
    prix: 1229.00,
    categorie: "Téléphonie",
    stock: 25,
    seuil_alerte: 10,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Bureau ergonomique réglable",
    description: "Bureau assis-debout électrique, plateau 160x80cm, chêne massif",
    prix: 899.00,
    categorie: "Mobilier",
    stock: 8,
    seuil_alerte: 3,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Chaise de bureau Herman Miller",
    description: "Fauteuil ergonomique Aeron, taille B, support lombaire",
    prix: 1450.00,
    categorie: "Mobilier",
    stock: 12,
    seuil_alerte: 4,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Écran Dell UltraSharp 32 pouces",
    description: "Moniteur 4K IPS, USB-C, calibrage colorimétrique professionnel",
    prix: 749.00,
    categorie: "Informatique",
    stock: 18,
    seuil_alerte: 6,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Imprimante laser HP LaserJet Pro",
    description: "Imprimante multifonction A4, recto-verso automatique, WiFi",
    prix: 329.00,
    categorie: "Informatique",
    stock: 22,
    seuil_alerte: 8,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Tablette Samsung Galaxy Tab S9",
    description: "Tablette Android 11 pouces, 256GB, S Pen inclus",
    prix: 899.00,
    categorie: "Informatique",
    stock: 14,
    seuil_alerte: 5,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Casque audio Sony WH-1000XM5",
    description: "Casque sans fil à réduction de bruit active, autonomie 30h",
    prix: 399.00,
    categorie: "Audio",
    stock: 30,
    seuil_alerte: 10,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Caméra Canon EOS R6 Mark II",
    description: "Appareil photo hybride 24MP, stabilisation 5 axes, 4K 60fps",
    prix: 2699.00,
    categorie: "Photo/Vidéo",
    stock: 6,
    seuil_alerte: 2,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Objectif Canon RF 24-70mm f/2.8",
    description: "Objectif zoom standard professionnel, stabilisation optique",
    prix: 2399.00,
    categorie: "Photo/Vidéo",
    stock: 8,
    seuil_alerte: 3,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Serveur Dell PowerEdge T340",
    description: "Serveur tour Intel Xeon E-2224, 16GB RAM, 2x1TB HDD",
    prix: 1899.00,
    categorie: "Serveurs",
    stock: 4,
    seuil_alerte: 2,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Switch réseau Cisco Catalyst",
    description: "Commutateur 24 ports Gigabit PoE+, gestion avancée",
    prix: 1299.00,
    categorie: "Réseau",
    stock: 10,
    seuil_alerte: 3,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Projecteur Epson EB-PU1007",
    description: "Vidéoprojecteur laser WUXGA, 7000 lumens, installation fixe",
    prix: 3299.00,
    categorie: "Audiovisuel",
    stock: 5,
    seuil_alerte: 2,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Onduleur APC Smart-UPS 1500VA",
    description: "Alimentation sans interruption, protection surtension, LCD",
    prix: 449.00,
    categorie: "Électricité",
    stock: 16,
    seuil_alerte: 5,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Disque dur externe Seagate 8TB",
    description: "Stockage externe USB 3.0, sauvegarde automatique",
    prix: 189.00,
    categorie: "Stockage",
    stock: 35,
    seuil_alerte: 12,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Clavier mécanique Logitech MX Keys",
    description: "Clavier sans fil rétroéclairé, touches tactiles",
    prix: 129.00,
    categorie: "Périphériques",
    stock: 28,
    seuil_alerte: 10,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Souris Logitech MX Master 3S",
    description: "Souris ergonomique sans fil, capteur 8000 DPI, molette MagSpeed",
    prix: 109.00,
    categorie: "Périphériques",
    stock: 32,
    seuil_alerte: 12,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Webcam Logitech Brio 4K",
    description: "Caméra web Ultra HD, autofocus, correction d'éclairage",
    prix: 199.00,
    categorie: "Périphériques",
    stock: 20,
    seuil_alerte: 8,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Microphone Blue Yeti",
    description: "Microphone USB professionnel, directivité multiple",
    prix: 149.00,
    categorie: "Audio",
    stock: 15,
    seuil_alerte: 5,
    unite: "pièce",
    tva: 20,
    actif: true
  },
  {
    nom: "Licence Microsoft Office 365",
    description: "Abonnement annuel Business Premium, 5 utilisateurs",
    prix: 129.00,
    categorie: "Logiciels",
    stock: 100,
    seuil_alerte: 20,
    unite: "licence",
    tva: 20,
    actif: true
  }
];

const entreprises = [
  {
    nom: "TechSolutions SARL",
    secteur: "Services informatiques",
    adresse: "15 Avenue des Champs-Élysées",
    ville: "Paris",
    codePostal: "75008",
    pays: "France",
    telephone: "01.42.56.78.90",
    email: "contact@techsolutions.fr",
    siteWeb: "www.techsolutions.fr",
    siret: "12345678901234",
    numeroTVA: "FR12345678901",
    actif: true
  },
  {
    nom: "Innovation Digital SAS",
    secteur: "Développement web",
    adresse: "42 Rue de la République",
    ville: "Lyon",
    codePostal: "69002",
    pays: "France",
    telephone: "04.78.92.15.63",
    email: "info@innovation-digital.fr",
    siteWeb: "www.innovation-digital.fr",
    siret: "98765432109876",
    numeroTVA: "FR98765432109",
    actif: true
  }
];

const users = [
  {
    nom: "Martin Dubois",
    email: "martin.dubois@techsolutions.fr",
    motDePasse: "password123",
    role: "RESPONSABLE",
    telephone: "06.12.34.56.78",
    adresse: "25 Rue de Rivoli, 75001 Paris",
    actif: true,
    entreprise: 0 // Index de TechSolutions
  },
  {
    nom: "Sophie Laurent",
    email: "sophie.laurent@innovation-digital.fr",
    motDePasse: "password123",
    role: "RESPONSABLE",
    telephone: "06.98.76.54.32",
    adresse: "18 Place Bellecour, 69002 Lyon",
    actif: true,
    entreprise: 1 // Index de Innovation Digital
  },
  {
    nom: "Pierre Moreau",
    email: "pierre.moreau@techsolutions.fr",
    motDePasse: "password123",
    role: "VENDEUR",
    telephone: "06.11.22.33.44",
    adresse: "8 Boulevard Saint-Germain, 75005 Paris",
    actif: true,
    entreprise: 0
  },
  {
    nom: "Julie Bernard",
    email: "julie.bernard@techsolutions.fr",
    motDePasse: "password123",
    role: "VENDEUR",
    telephone: "06.55.66.77.88",
    adresse: "12 Rue du Louvre, 75001 Paris",
    actif: true,
    entreprise: 0
  },
  {
    nom: "Thomas Petit",
    email: "thomas.petit@techsolutions.fr",
    motDePasse: "password123",
    role: "VENDEUR",
    telephone: "06.99.88.77.66",
    adresse: "30 Avenue Montaigne, 75008 Paris",
    actif: true,
    entreprise: 0
  },
  {
    nom: "Marie Rousseau",
    email: "marie.rousseau@innovation-digital.fr",
    motDePasse: "password123",
    role: "VENDEUR",
    telephone: "06.44.55.66.77",
    adresse: "5 Quai Saint-Antoine, 69002 Lyon",
    actif: true,
    entreprise: 1
  },
  {
    nom: "Antoine Leroy",
    email: "antoine.leroy@innovation-digital.fr",
    motDePasse: "password123",
    role: "VENDEUR",
    telephone: "06.33.44.55.66",
    adresse: "22 Rue de la Bourse, 69002 Lyon",
    actif: true,
    entreprise: 1
  },
  {
    nom: "Camille Girard",
    email: "camille.girard@innovation-digital.fr",
    motDePasse: "password123",
    role: "VENDEUR",
    telephone: "06.22.33.44.55",
    adresse: "14 Place des Terreaux, 69001 Lyon",
    actif: true,
    entreprise: 1
  }
];

const abonnements = [
  {
    entreprise: 0, // TechSolutions
    responsable: 0, // Martin Dubois
    dateDebut: new Date('2024-01-01'),
    dateFin: new Date('2024-12-31'),
    duree: "1_AN",
    statut: "ACTIF",
    fonctionnalitesActivees: {
      nombreUtilisateursMax: 50,
      stockageDocumentsGo: 100,
      modulesActifs: ['devis', 'factures', 'clients', 'produits', 'statistiques', 'rapports', 'api']
    },
    notes: "Abonnement Premium - Facturation illimitée, Support prioritaire"
  },
  {
    entreprise: 1, // Innovation Digital
    responsable: 1, // Sophie Laurent
    dateDebut: new Date('2024-02-15'),
    dateFin: new Date('2025-02-14'),
    duree: "1_AN",
    statut: "ACTIF",
    fonctionnalitesActivees: {
      nombreUtilisateursMax: 20,
      stockageDocumentsGo: 50,
      modulesActifs: ['devis', 'factures', 'clients', 'produits', 'statistiques']
    },
    notes: "Abonnement Business - Gestion équipe, Support email"
  }
];

const clients = [
  {
    type: "ENTREPRISE",
    nom: "Carrefour France",
    email: "achats@carrefour.fr",
    telephone: "01.41.04.26.00",
    contact: "Marie Dupont - Responsable Achats",
    cin: "55498481200026",
    adresse: "93 Avenue de Paris",
    ville: "Boulogne-Billancourt",
    codePostal: "92100",
    pays: "France",
    siret: "55498481200026",
    numeroTVA: "FR55498481200",
    secteur: "Grande distribution",
    categorie: "Grand compte",
    actif: true,
    vendeurId: 2 // Pierre Moreau
  },
  {
    type: "ENTREPRISE",
    nom: "Orange Business Services",
    email: "partenaires@orange-business.com",
    telephone: "01.44.44.22.22",
    adresse: "78 Rue Olivier de Serres",
    ville: "Paris",
    codePostal: "75015",
    pays: "France",
    siret: "38012986700123",
    numeroTVA: "FR38012986700",
    secteur: "Télécommunications",
    categorie: "Partenaire",
    actif: true,
    vendeur: 3 // Julie Bernard
  },
  {
    type: "ENTREPRISE",
    nom: "Renault Group",
    email: "procurement@renault.com",
    telephone: "01.76.84.04.04",
    adresse: "13-15 Quai Alphonse Le Gallo",
    ville: "Boulogne-Billancourt",
    codePostal: "92100",
    pays: "France",
    siret: "77560091200410",
    numeroTVA: "FR77560091200",
    secteur: "Automobile",
    categorie: "Grand compte",
    actif: true,
    vendeur: 4 // Thomas Petit
  },
  {
    type: "ENTREPRISE",
    nom: "BNP Paribas",
    email: "achats.generaux@bnpparibas.com",
    telephone: "01.40.14.45.46",
    adresse: "16 Boulevard des Italiens",
    ville: "Paris",
    codePostal: "75009",
    pays: "France",
    siret: "66200020200056",
    numeroTVA: "FR66200020200",
    secteur: "Banque",
    categorie: "Partenaire",
    actif: true,
    vendeur: 5 // Marie Rousseau
  },
  {
    type: "ENTREPRISE",
    nom: "Airbus Defence and Space",
    email: "suppliers@airbus.com",
    telephone: "05.62.11.12.13",
    adresse: "31 Rue des Cosmonautes",
    ville: "Toulouse",
    codePostal: "31400",
    pays: "France",
    siret: "38348142600123",
    numeroTVA: "FR38348142600",
    secteur: "Aéronautique",
    categorie: "Grand compte",
    actif: true,
    vendeur: 6 // Antoine Leroy
  },
  {
    type: "ENTREPRISE",
    nom: "Société Générale",
    email: "achats@socgen.com",
    telephone: "01.42.14.20.00",
    adresse: "29 Boulevard Haussmann",
    ville: "Paris",
    codePostal: "75009",
    pays: "France",
    siret: "55212752300123",
    numeroTVA: "FR55212752300",
    secteur: "Banque",
    categorie: "Client standard",
    actif: true,
    vendeur: 7 // Camille Girard
  },
  {
    type: "ENTREPRISE",
    nom: "Thales Group",
    email: "purchasing@thalesgroup.com",
    telephone: "01.57.77.80.00",
    adresse: "Tour Carpe Diem, Place des Corolles",
    ville: "Courbevoie",
    codePostal: "92400",
    pays: "France",
    siret: "55212752300456",
    numeroTVA: "FR55212752300",
    secteur: "Défense",
    categorie: "Grand compte",
    actif: true,
    vendeur: 2 // Pierre Moreau
  },
  {
    type: "ENTREPRISE",
    nom: "L'Oréal Paris",
    email: "achats@loreal.com",
    telephone: "01.47.56.70.00",
    adresse: "14 Rue Royale",
    ville: "Paris",
    codePostal: "75008",
    pays: "France",
    siret: "63200020200789",
    numeroTVA: "FR63200020200",
    secteur: "Cosmétiques",
    categorie: "Partenaire",
    actif: true,
    vendeur: 3 // Julie Bernard
  },
  {
    type: "ENTREPRISE",
    nom: "Schneider Electric",
    email: "suppliers@schneider-electric.com",
    telephone: "01.41.29.70.00",
    adresse: "35 Rue Joseph Monier",
    ville: "Rueil-Malmaison",
    codePostal: "92500",
    pays: "France",
    siret: "54205118000123",
    numeroTVA: "FR54205118000",
    secteur: "Électricité",
    categorie: "Client standard",
    actif: true,
    vendeur: 4 // Thomas Petit
  },
  {
    type: "ENTREPRISE",
    nom: "Capgemini",
    email: "procurement@capgemini.com",
    telephone: "01.47.54.50.00",
    adresse: "11 Rue de Tilsitt",
    ville: "Paris",
    codePostal: "75017",
    pays: "France",
    siret: "32218745600123",
    numeroTVA: "FR32218745600",
    secteur: "Conseil IT",
    categorie: "Partenaire",
    actif: true,
    vendeur: 5 // Marie Rousseau
  },
  {
    type: "ENTREPRISE",
    nom: "Auchan Retail",
    email: "achats@auchan.fr",
    telephone: "03.20.81.68.00",
    adresse: "40 Avenue de Flandre",
    ville: "Villeneuve-d'Ascq",
    codePostal: "59650",
    pays: "France",
    siret: "41234567890123",
    numeroTVA: "FR41234567890",
    secteur: "Grande distribution",
    categorie: "Client standard",
    actif: true,
    vendeur: 6 // Antoine Leroy
  },
  {
    type: "ENTREPRISE",
    nom: "Bouygues Construction",
    email: "achats@bouygues-construction.com",
    telephone: "01.30.60.33.00",
    adresse: "1 Avenue Eugène Freyssinet",
    ville: "Guyancourt",
    codePostal: "78280",
    pays: "France",
    siret: "57200020200456",
    numeroTVA: "FR57200020200",
    secteur: "BTP",
    categorie: "Grand compte",
    actif: true,
    vendeur: 7 // Camille Girard
  },
  {
    type: "ENTREPRISE",
    nom: "Danone",
    email: "suppliers@danone.com",
    telephone: "01.44.35.20.20",
    adresse: "17 Boulevard Haussmann",
    ville: "Paris",
    codePostal: "75009",
    pays: "France",
    siret: "55212752300789",
    numeroTVA: "FR55212752300",
    secteur: "Agroalimentaire",
    categorie: "Partenaire",
    actif: true,
    vendeur: 2 // Pierre Moreau
  },
  {
    type: "ENTREPRISE",
    nom: "EDF",
    email: "achats@edf.fr",
    telephone: "01.40.42.22.22",
    adresse: "22-30 Avenue de Wagram",
    ville: "Paris",
    codePostal: "75008",
    pays: "France",
    siret: "55200020200123",
    numeroTVA: "FR55200020200",
    secteur: "Énergie",
    categorie: "Grand compte",
    actif: true,
    vendeur: 3 // Julie Bernard
  },
  {
    type: "ENTREPRISE",
    nom: "Michelin",
    email: "purchasing@michelin.com",
    telephone: "04.73.32.20.00",
    adresse: "23 Place des Carmes-Déchaux",
    ville: "Clermont-Ferrand",
    codePostal: "63000",
    pays: "France",
    siret: "85520002020456",
    numeroTVA: "FR85520002020",
    secteur: "Pneumatiques",
    categorie: "Client standard",
    actif: true,
    vendeur: 4 // Thomas Petit
  },
  {
    type: "PARTICULIER",
    nom: "Jean Dupont",
    email: "jean.dupont@gmail.com",
    telephone: "06.12.34.56.78",
    adresse: "15 Rue de la Paix",
    ville: "Paris",
    codePostal: "75001",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 2 // Pierre Moreau
  },
  {
    type: "PARTICULIER",
    nom: "Marie Lefevre",
    email: "marie.lefevre@outlook.fr",
    telephone: "06.98.76.54.32",
    adresse: "8 Avenue des Champs",
    ville: "Lyon",
    codePostal: "69001",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 3 // Julie Bernard
  },
  {
    type: "PARTICULIER",
    nom: "Pierre Martin",
    email: "pierre.martin@yahoo.fr",
    telephone: "06.11.22.33.44",
    adresse: "22 Boulevard Victor Hugo",
    ville: "Marseille",
    codePostal: "13001",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 4 // Thomas Petit
  },
  {
    type: "PARTICULIER",
    nom: "Sophie Durand",
    email: "sophie.durand@free.fr",
    telephone: "06.55.66.77.88",
    adresse: "5 Place de la République",
    ville: "Toulouse",
    codePostal: "31000",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 5 // Marie Rousseau
  },
  {
    type: "PARTICULIER",
    nom: "Antoine Moreau",
    email: "antoine.moreau@orange.fr",
    telephone: "06.99.88.77.66",
    adresse: "12 Rue du Commerce",
    ville: "Nice",
    codePostal: "06000",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 6 // Antoine Leroy
  },
  {
    type: "PARTICULIER",
    nom: "Camille Rousseau",
    email: "camille.rousseau@sfr.fr",
    telephone: "06.44.55.66.77",
    adresse: "18 Avenue de la Liberté",
    ville: "Strasbourg",
    codePostal: "67000",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 7 // Camille Girard
  },
  {
    type: "PARTICULIER",
    nom: "Thomas Bernard",
    email: "thomas.bernard@laposte.net",
    telephone: "06.33.44.55.66",
    adresse: "9 Rue de la Gare",
    ville: "Nantes",
    codePostal: "44000",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 2 // Pierre Moreau
  },
  {
    type: "PARTICULIER",
    nom: "Julie Petit",
    email: "julie.petit@numericable.fr",
    telephone: "06.22.33.44.55",
    adresse: "7 Place du Marché",
    ville: "Bordeaux",
    codePostal: "33000",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 3 // Julie Bernard
  },
  {
    type: "PARTICULIER",
    nom: "Nicolas Leroy",
    email: "nicolas.leroy@bbox.fr",
    telephone: "06.77.88.99.00",
    adresse: "14 Rue des Écoles",
    ville: "Lille",
    codePostal: "59000",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 4 // Thomas Petit
  },
  {
    type: "PARTICULIER",
    nom: "Émilie Girard",
    email: "emilie.girard@alice.fr",
    telephone: "06.66.77.88.99",
    adresse: "3 Boulevard de la Mer",
    ville: "Montpellier",
    codePostal: "34000",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 5 // Marie Rousseau
  },
  {
    type: "PARTICULIER",
    nom: "Maxime Roux",
    email: "maxime.roux@club-internet.fr",
    telephone: "06.55.44.33.22",
    adresse: "11 Avenue Jean Jaurès",
    ville: "Rennes",
    codePostal: "35000",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 6 // Antoine Leroy
  },
  {
    type: "PARTICULIER",
    nom: "Laura Blanc",
    email: "laura.blanc@neuf.fr",
    telephone: "06.44.33.22.11",
    adresse: "6 Rue de l'Église",
    ville: "Reims",
    codePostal: "51100",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 7 // Camille Girard
  },
  {
    type: "PARTICULIER",
    nom: "Alexandre Noir",
    email: "alexandre.noir@cegetel.net",
    telephone: "06.33.22.11.00",
    adresse: "20 Place de l'Hôtel de Ville",
    ville: "Dijon",
    codePostal: "21000",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 2 // Pierre Moreau
  },
  {
    type: "PARTICULIER",
    nom: "Céline Vert",
    email: "celine.vert@tiscali.fr",
    telephone: "06.22.11.00.99",
    adresse: "4 Rue de la Fontaine",
    ville: "Angers",
    codePostal: "49000",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 3 // Julie Bernard
  },
  {
    type: "PARTICULIER",
    nom: "Julien Rouge",
    email: "julien.rouge@9online.fr",
    telephone: "06.11.00.99.88",
    adresse: "16 Avenue de la Paix",
    ville: "Le Mans",
    codePostal: "72000",
    pays: "France",
    categorie: "Particulier",
    actif: true,
    vendeur: 4 // Thomas Petit
  }
];

const livreurs = [
  {
    nom: "Marc Deliveroo",
    email: "marc.deliveroo@gmail.com",
    telephone: "06.12.34.56.78",
    adresse: "10 Rue de la Livraison",
    ville: "Paris",
    codePostal: "75001",
    vehicule: "Vélo électrique",
    zonesLivraison: ["75001", "75002", "75003", "75004"],
    disponible: true,
    actif: true
  },
  {
    nom: "Sophie Transport",
    email: "sophie.transport@outlook.fr",
    telephone: "06.98.76.54.32",
    adresse: "25 Avenue du Transport",
    ville: "Lyon",
    codePostal: "69001",
    vehicule: "Scooter",
    zonesLivraison: ["69001", "69002", "69003"],
    disponible: true,
    actif: true
  },
  {
    nom: "Pierre Express",
    email: "pierre.express@yahoo.fr",
    telephone: "06.11.22.33.44",
    adresse: "8 Boulevard Rapide",
    ville: "Marseille",
    codePostal: "13001",
    vehicule: "Camionnette",
    zonesLivraison: ["13001", "13002", "13003", "13004", "13005"],
    disponible: false,
    actif: true
  },
  {
    nom: "Marie Speed",
    email: "marie.speed@free.fr",
    telephone: "06.55.66.77.88",
    adresse: "15 Place de la Vitesse",
    ville: "Toulouse",
    codePostal: "31000",
    vehicule: "Vélo",
    zonesLivraison: ["31000", "31100", "31200"],
    disponible: true,
    actif: true
  },
  {
    nom: "Antoine Coursier",
    email: "antoine.coursier@orange.fr",
    telephone: "06.99.88.77.66",
    adresse: "12 Rue du Coursier",
    ville: "Nice",
    codePostal: "06000",
    vehicule: "Moto",
    zonesLivraison: ["06000", "06100", "06200"],
    disponible: true,
    actif: true
  },
  {
    nom: "Camille Rapid",
    email: "camille.rapid@sfr.fr",
    telephone: "06.44.55.66.77",
    adresse: "18 Avenue de la Course",
    ville: "Strasbourg",
    codePostal: "67000",
    vehicule: "Vélo électrique",
    zonesLivraison: ["67000", "67100"],
    disponible: true,
    actif: true
  },
  {
    nom: "Thomas Livraison",
    email: "thomas.livraison@laposte.net",
    telephone: "06.33.44.55.66",
    adresse: "9 Rue de la Distribution",
    ville: "Nantes",
    codePostal: "44000",
    vehicule: "Camionnette",
    zonesLivraison: ["44000", "44100", "44200", "44300"],
    disponible: false,
    actif: true
  },
  {
    nom: "Julie Expédition",
    email: "julie.expedition@numericable.fr",
    telephone: "06.22.33.44.55",
    adresse: "7 Place de l'Expédition",
    ville: "Bordeaux",
    codePostal: "33000",
    vehicule: "Scooter",
    zonesLivraison: ["33000", "33100", "33200"],
    disponible: true,
    actif: true
  }
];

async function generateTestData() {
  try {
    console.log('🚀 Début de la génération des données de test...');

    console.log('🧹 Nettoyage des collections existantes...');
    await Promise.all([
      UserModel.deleteMany({}),
      ClientModel.deleteMany({}),
      ProduitModel.deleteMany({}),
      DevisModel.deleteMany({}),
      FactureModel.deleteMany({}),
      LivreurModel.deleteMany({}),
      EntrepriseModel.deleteMany({}),
      AbonnementModel.deleteMany({})
    ]);

    console.log('🏢 Insertion des entreprises...');
    const entreprisesInserted = await EntrepriseModel.insertMany(entreprises);
    console.log('✅ ' + entreprisesInserted.length + ' entreprises insérées');

    console.log('👥 Insertion des utilisateurs...');
    const usersWithHashedPasswords = await Promise.all(
      users.map(async (user) => ({
        ...user,
        motDePasse: await bcrypt.hash(user.motDePasse, 10),
        entreprise: entreprisesInserted[user.entreprise]._id
      }))
    );
    const usersInserted = await UserModel.insertMany(usersWithHashedPasswords);
    console.log('✅ ' + usersInserted.length + ' utilisateurs insérés');

    console.log('💳 Insertion des abonnements...');
    const abonnementsWithIds = abonnements.map(abonnement => ({
      ...abonnement,
      entrepriseId: entreprisesInserted[abonnement.entreprise]._id,
      responsableId: usersInserted[abonnement.responsable]._id
    }));
    const abonnementsInserted = await AbonnementModel.insertMany(abonnementsWithIds);
    console.log('✅ ' + abonnementsInserted.length + ' abonnements insérés');

    console.log('📦 Insertion des produits...');
    const produitsInserted = await ProduitModel.insertMany(produits);
    console.log('✅ ' + produitsInserted.length + ' produits insérés');

    console.log('👤 Insertion des clients...');
    const clientsWithVendeurs = clients.map(client => ({
      ...client,
      vendeur: usersInserted[client.vendeur]._id
    }));
    const clientsInserted = await ClientModel.insertMany(clientsWithVendeurs);
    console.log('✅ ' + clientsInserted.length + ' clients insérés');

    console.log('🚚 Insertion des livreurs...');
    const livreursInserted = await LivreurModel.insertMany(livreurs);
    console.log('✅ ' + livreursInserted.length + ' livreurs insérés');

    console.log('🎉 Génération des données de test terminée avec succès !');
    console.log('📊 Résumé :');
    console.log('  - Entreprises : ' + entreprisesInserted.length);
    console.log('  - Abonnements : ' + abonnementsInserted.length);
    console.log('  - Utilisateurs : ' + usersInserted.length);
    console.log('  - Produits : ' + produitsInserted.length);
    console.log('  - Clients : ' + clientsInserted.length);
    console.log('  - Livreurs : ' + livreursInserted.length);

  } catch (error) {
    console.error('❌ Erreur lors de la génération des données :', error);
  } finally {
    mongoose.connection.close();
  }
}

if (require.main === module) {
  generateTestData();
}

module.exports = { generateTestData };
