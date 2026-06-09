const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/UserModel');
const Entreprise = require('../models/EntrepriseModel');
const Vendeur = require('../models/VendeurModel');
const Client = require('../models/ClientModel');
const Facture = require('../models/FactureModel');
const Devis = require('../models/DevisModel');
const Produit = require('../models/ProduitModel');

// Connexion à la base de données
mongoose.connect('mongodb://localhost:27017/invoice-quote-management', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('Connected to MongoDB for seeding data'))
.catch(err => console.error('Error connecting to MongoDB:', err));

// Fonction pour hacher les mots de passe
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};

// Fonction pour générer un numéro aléatoire entre min et max
const getRandomInt = (min, max) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

// Fonction pour générer une date aléatoire dans les derniers mois
const getRandomDate = (months = 6) => {
  const date = new Date();
  date.setMonth(date.getMonth() - getRandomInt(0, months));
  date.setDate(getRandomInt(1, 28));
  return date;
};

// Fonction pour générer un statut aléatoire pour les factures
const getRandomInvoiceStatus = () => {
  const statuses = ['DRAFT', 'SENT', 'PAID', 'CANCELED'];
  return statuses[getRandomInt(0, statuses.length - 1)];
};

// Fonction pour générer un statut aléatoire pour les devis
const getRandomQuoteStatus = () => {
  const statuses = ['BROUILLON', 'ENVOYÉ', 'ACCEPTÉ', 'REFUSÉ', 'EXPIRÉ'];
  return statuses[getRandomInt(0, statuses.length - 1)];
};

// Fonction principale pour générer les données
const seedData = async () => {
  try {
    // Nettoyer la base de données
    await User.deleteMany({});
    await Entreprise.deleteMany({});
    await Vendeur.deleteMany({});
    await Client.deleteMany({});
    await Facture.deleteMany({});
    await Devis.deleteMany({});
    await Produit.deleteMany({});

    console.log('Database cleaned');

    // Créer des produits
    const products = [];
    const productNames = [
      'Ordinateur portable', 'Smartphone', 'Tablette', 'Écran', 'Clavier', 
      'Souris', 'Imprimante', 'Scanner', 'Serveur', 'Routeur', 'Switch', 
      'Câble réseau', 'Disque dur', 'SSD', 'RAM'
    ];

    for (let i = 0; i < productNames.length; i++) {
      const product = new Produit({
        nom: productNames[i],
        description: `Description pour ${productNames[i]}`,
        prix: getRandomInt(50, 1000)
      });
      await product.save();
      products.push(product);
    }

    console.log(`${products.length} products created`);

    // Créer 2 entreprises
    const entreprises = [];
    const entrepriseData = [
      {
        nom: 'Tech Solutions',
        raisonSociale: 'Tech Solutions SARL',
        numéroFiscal: 'TS123456789',
        numéroTVA: 'FR12345678901',
        formeJuridique: 'SARL',
        capitalSocial: '50000',
        adresse: '123 Rue de la Tech',
        codePostal: '75001',
        ville: 'Paris',
        pays: 'France',
        telephone: '0123456789',
        email: 'contact@techsolutions.com',
        siteWeb: 'www.techsolutions.com',
        language: 'fr'
      },
      {
        nom: 'Digital Services',
        raisonSociale: 'Digital Services SAS',
        numéroFiscal: 'DS987654321',
        numéroTVA: 'FR98765432109',
        formeJuridique: 'SAS',
        capitalSocial: '100000',
        adresse: '456 Avenue du Digital',
        codePostal: '69002',
        ville: 'Lyon',
        pays: 'France',
        telephone: '0987654321',
        email: 'contact@digitalservices.com',
        siteWeb: 'www.digitalservices.com',
        language: 'en'
      }
    ];

    for (const data of entrepriseData) {
      const entreprise = new Entreprise(data);
      await entreprise.save();
      entreprises.push(entreprise);
    }

    console.log(`${entreprises.length} entreprises created`);

    // Créer 5 clients
    const clients = [];
    const clientData = [
      {
        nom: 'Société Alpha',
        adresse: '10 Rue Alpha, 75002 Paris',
        email: 'contact@alpha.com',
        contact: 'Jean Dupont'
      },
      {
        nom: 'Entreprise Beta',
        adresse: '20 Avenue Beta, 69003 Lyon',
        email: 'contact@beta.com',
        contact: 'Marie Martin'
      },
      {
        nom: 'Gamma Consulting',
        adresse: '30 Boulevard Gamma, 33000 Bordeaux',
        email: 'contact@gamma.com',
        contact: 'Pierre Durand'
      },
      {
        nom: 'Delta Corp',
        adresse: '40 Place Delta, 59000 Lille',
        email: 'contact@delta.com',
        contact: 'Sophie Lefebvre'
      },
      {
        nom: 'Epsilon Industries',
        adresse: '50 Rue Epsilon, 13001 Marseille',
        email: 'contact@epsilon.com',
        contact: 'Thomas Bernard'
      }
    ];

    for (const data of clientData) {
      const client = new Client(data);
      await client.save();
      clients.push(client);
    }

    console.log(`${clients.length} clients created`);

    // Créer 4 vendeurs pour chaque entreprise (8 au total)
    const vendeurs = [];
    const vendeurData = [
      // Vendeurs pour Tech Solutions
      {
        nom: 'Dubois',
        prenom: 'Jean',
        email: 'jean.dubois@techsolutions.com',
        motDePasse: await hashPassword('Vendeur123'),
        telephone: '0123456701',
        adresse: '1 Rue des Vendeurs, Paris',
        entrepriseId: entreprises[0]._id,
        language: 'fr'
      },
      {
        nom: 'Martin',
        prenom: 'Sophie',
        email: 'sophie.martin@techsolutions.com',
        motDePasse: await hashPassword('Vendeur123'),
        telephone: '0123456702',
        adresse: '2 Rue des Vendeurs, Paris',
        entrepriseId: entreprises[0]._id,
        language: 'fr'
      },
      {
        nom: 'Petit',
        prenom: 'Thomas',
        email: 'thomas.petit@techsolutions.com',
        motDePasse: await hashPassword('Vendeur123'),
        telephone: '0123456703',
        adresse: '3 Rue des Vendeurs, Paris',
        entrepriseId: entreprises[0]._id,
        language: 'fr'
      },
      {
        nom: 'Leroy',
        prenom: 'Julie',
        email: 'julie.leroy@techsolutions.com',
        motDePasse: await hashPassword('Vendeur123'),
        telephone: '0123456704',
        adresse: '4 Rue des Vendeurs, Paris',
        entrepriseId: entreprises[0]._id,
        language: 'fr'
      },
      // Vendeurs pour Digital Services
      {
        nom: 'Moreau',
        prenom: 'Pierre',
        email: 'pierre.moreau@digitalservices.com',
        motDePasse: await hashPassword('Vendeur123'),
        telephone: '0987654301',
        adresse: '1 Avenue des Vendeurs, Lyon',
        entrepriseId: entreprises[1]._id,
        language: 'en'
      },
      {
        nom: 'Simon',
        prenom: 'Marie',
        email: 'marie.simon@digitalservices.com',
        motDePasse: await hashPassword('Vendeur123'),
        telephone: '0987654302',
        adresse: '2 Avenue des Vendeurs, Lyon',
        entrepriseId: entreprises[1]._id,
        language: 'en'
      },
      {
        nom: 'Fournier',
        prenom: 'Lucas',
        email: 'lucas.fournier@digitalservices.com',
        motDePasse: await hashPassword('Vendeur123'),
        telephone: '0987654303',
        adresse: '3 Avenue des Vendeurs, Lyon',
        entrepriseId: entreprises[1]._id,
        language: 'en'
      },
      {
        nom: 'Michel',
        prenom: 'Emma',
        email: 'emma.michel@digitalservices.com',
        motDePasse: await hashPassword('Vendeur123'),
        telephone: '0987654304',
        adresse: '4 Avenue des Vendeurs, Lyon',
        entrepriseId: entreprises[1]._id,
        language: 'en'
      }
    ];

    for (const data of vendeurData) {
      const vendeur = new Vendeur(data);
      await vendeur.save();
      vendeurs.push(vendeur);

      // Créer également un utilisateur avec le rôle VENDEUR
      const user = new User({
        nom: `${data.prenom} ${data.nom}`,
        email: data.email,
        motDePasse: data.motDePasse,
        role: 'VENDEUR',
        language: data.language
      });
      await user.save();
    }

    console.log(`${vendeurs.length} vendeurs created`);

    // Créer des comptes utilisateurs pour les entreprises
    const users = [];
    for (let i = 0; i < entreprises.length; i++) {
      const user = new User({
        nom: entreprises[i].nom,
        email: entreprises[i].email,
        motDePasse: await hashPassword('Entreprise123'),
        role: 'ENTREPRISE',
        language: entreprises[i].language
      });
      await user.save();
      users.push(user);
    }

    // Créer un compte administrateur
    const adminUser = new User({
      nom: 'Administrateur',
      email: 'admin@facturesapp.com',
      motDePasse: await hashPassword('Admin123'),
      role: 'ADMIN',
      language: 'fr'
    });
    await adminUser.save();
    users.push(adminUser);

    console.log(`${users.length} users created`);

    // Créer 10 factures avec différents statuts
    const factures = [];
    for (let i = 0; i < 10; i++) {
      const clientIndex = getRandomInt(0, clients.length - 1);
      const vendeurIndex = getRandomInt(0, vendeurs.length - 1);
      const status = getRandomInvoiceStatus();
      
      // Générer des lignes de facture
      const lignes = [];
      const numLines = getRandomInt(1, 5);
      let total = 0;
      
      for (let j = 0; j < numLines; j++) {
        const productIndex = getRandomInt(0, products.length - 1);
        const quantite = getRandomInt(1, 10);
        const prixUnitaire = products[productIndex].prix;
        const montantHT = quantite * prixUnitaire;
        const tauxTVA = 20;
        const montantTTC = montantHT * (1 + tauxTVA / 100);
        
        total += montantTTC;
        
        lignes.push({
          produit: products[productIndex]._id,
          description: products[productIndex].nom,
          quantite: quantite,
          prixUnitaire: prixUnitaire,
          montantHT: montantHT,
          montantTTC: montantTTC
        });
      }
      
      const facture = new Facture({
        numero: `FACT-2023-${1000 + i}`,
        clientId: clients[clientIndex]._id,
        dateEmission: getRandomDate(),
        lignes: lignes,
        notes: 'Facture générée automatiquement',
        statut: status,
        total: Math.round(total * 100) / 100,
        tauxTVA: 20
      });
      
      await facture.save();
      factures.push(facture);
    }

    console.log(`${factures.length} factures created`);

    // Créer 8 devis avec différents statuts
    const devis = [];
    for (let i = 0; i < 8; i++) {
      const clientIndex = getRandomInt(0, clients.length - 1);
      const vendeurIndex = getRandomInt(0, vendeurs.length - 1);
      const status = getRandomQuoteStatus();
      
      // Générer des lignes de devis
      const lignes = [];
      const numLines = getRandomInt(1, 5);
      let total = 0;
      let montantHT = 0;
      let montantTTC = 0;
      
      for (let j = 0; j < numLines; j++) {
        const productIndex = getRandomInt(0, products.length - 1);
        const quantite = getRandomInt(1, 10);
        const prixUnitaire = products[productIndex].prix;
        const lineHT = quantite * prixUnitaire;
        const tauxTVA = 20;
        const lineTTC = lineHT * (1 + tauxTVA / 100);
        
        montantHT += lineHT;
        montantTTC += lineTTC;
        
        lignes.push({
          produit: products[productIndex]._id,
          description: products[productIndex].nom,
          quantite: quantite,
          prixUnitaire: prixUnitaire,
          montantHT: lineHT,
          montantTTC: lineTTC
        });
      }
      
      const devisItem = new Devis({
        numéro: `DEV-2023-${2000 + i}`,
        clientId: clients[clientIndex]._id,
        dateCréation: getRandomDate(),
        dateValidite: new Date(new Date().setMonth(new Date().getMonth() + 1)),
        statut: status,
        total: Math.round(montantTTC * 100) / 100,
        montantHT: Math.round(montantHT * 100) / 100,
        montantTTC: Math.round(montantTTC * 100) / 100,
        tauxTVA: 20,
        notes: 'Devis généré automatiquement',
        lignes: lignes
      });
      
      await devisItem.save();
      devis.push(devisItem);
    }

    console.log(`${devis.length} devis created`);
    console.log('All data has been seeded successfully!');
    
    // Afficher les informations de connexion
    console.log('\nInformations de connexion:');
    console.log('-------------------------');
    console.log('Admin:');
    console.log('Email: admin@facturesapp.com');
    console.log('Mot de passe: Admin123');
    console.log('\nEntreprises:');
    entrepriseData.forEach((e, i) => {
      console.log(`${i+1}. ${e.nom}`);
      console.log(`   Email: ${e.email}`);
      console.log(`   Mot de passe: Entreprise123`);
    });
    console.log('\nVendeurs:');
    vendeurData.forEach((v, i) => {
      console.log(`${i+1}. ${v.prenom} ${v.nom}`);
      console.log(`   Email: ${v.email}`);
      console.log(`   Mot de passe: Vendeur123`);
    });
    
    // Fermer la connexion à la base de données
    mongoose.connection.close();
    
  } catch (error) {
    console.error('Error seeding data:', error);
    mongoose.connection.close();
  }
};

// Exécuter la fonction de génération de données
seedData();
