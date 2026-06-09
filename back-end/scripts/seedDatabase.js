const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const moment = require('moment');

// Import models
const User = require('../models/UserModel');
const Client = require('../models/ClientModel');
const Facture = require('../models/FactureModel');
const Devis = require('../models/DevisModel');
const Produit = require('../models/ProduitModel');
const Paiement = require('../models/PaiementModel');

// Connect to MongoDB
require('../connectdb.js');

// Sample data
const entreprises = [
  { nom: 'TechSolutions', secteur: 'Informatique', taille: 'Moyenne' },
  { nom: 'EcoConstruct', secteur: 'Construction', taille: 'Grande' },
  { nom: 'MediCare', secteur: 'Santé', taille: 'Grande' },
  { nom: 'FoodDelights', secteur: 'Restauration', taille: 'Petite' },
  { nom: 'TransportExpress', secteur: 'Transport', taille: 'Moyenne' },
  { nom: 'EducaPlus', secteur: 'Éducation', taille: 'Moyenne' },
  { nom: 'FinanceConsult', secteur: 'Finance', taille: 'Petite' },
  { nom: 'MarketingPro', secteur: 'Marketing', taille: 'Petite' },
  { nom: 'LegalAdvice', secteur: 'Juridique', taille: 'Moyenne' },
  { nom: 'HotelLuxe', secteur: 'Hôtellerie', taille: 'Grande' },
  { nom: 'AgroFresh', secteur: 'Agriculture', taille: 'Moyenne' },
  { nom: 'FashionTrend', secteur: 'Mode', taille: 'Petite' },
  { nom: 'RealEstate', secteur: 'Immobilier', taille: 'Moyenne' },
  { nom: 'MediaGroup', secteur: 'Médias', taille: 'Grande' },
  { nom: 'SportFitness', secteur: 'Sport', taille: 'Petite' }
];

const produits = [
  { nom: 'Consultation informatique', description: 'Service de consultation en informatique', prix: 120, type: 'Service' },
  { nom: 'Développement web', description: 'Création de sites web sur mesure', prix: 1500, type: 'Service' },
  { nom: 'Maintenance informatique', description: 'Service de maintenance mensuel', prix: 200, type: 'Service' },
  { nom: 'Ordinateur portable', description: 'Ordinateur portable haute performance', prix: 1200, type: 'Produit' },
  { nom: 'Serveur dédié', description: 'Serveur dédié pour entreprise', prix: 3000, type: 'Produit' },
  { nom: 'Licence logiciel', description: 'Licence annuelle pour logiciel professionnel', prix: 500, type: 'Produit' },
  { nom: 'Formation', description: 'Formation professionnelle (par jour)', prix: 800, type: 'Service' },
  { nom: 'Audit de sécurité', description: 'Audit complet de sécurité informatique', prix: 2500, type: 'Service' },
  { nom: 'Imprimante multifonction', description: 'Imprimante professionnelle multifonction', prix: 450, type: 'Produit' },
  { nom: 'Stockage cloud', description: 'Service de stockage cloud (par an)', prix: 300, type: 'Service' },
  { nom: 'Téléphone professionnel', description: 'Téléphone mobile professionnel', prix: 600, type: 'Produit' },
  { nom: 'Installation réseau', description: 'Installation complète de réseau', prix: 1800, type: 'Service' },
  { nom: 'Écran 27 pouces', description: 'Écran professionnel 27 pouces', prix: 350, type: 'Produit' },
  { nom: 'Clavier et souris', description: 'Ensemble clavier et souris ergonomiques', prix: 120, type: 'Produit' },
  { nom: 'Antivirus entreprise', description: 'Licence antivirus pour entreprise (10 postes)', prix: 400, type: 'Produit' },
  { nom: 'Assistance technique', description: 'Assistance technique (par heure)', prix: 80, type: 'Service' },
  { nom: 'Câblage réseau', description: 'Service de câblage réseau (par mètre)', prix: 15, type: 'Service' },
  { nom: 'Disque dur externe', description: 'Disque dur externe 2TB', prix: 150, type: 'Produit' },
  { nom: 'Routeur professionnel', description: 'Routeur haute performance pour entreprise', prix: 280, type: 'Produit' },
  { nom: 'Développement application mobile', description: 'Création d\'application mobile sur mesure', prix: 3500, type: 'Service' }
];

const noms = [
  'Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau',
  'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'David', 'Bertrand', 'Roux', 'Vincent', 'Fournier',
  'Morel', 'Girard', 'Andre', 'Lefevre', 'Mercier', 'Dupont', 'Lambert', 'Bonnet', 'Francois', 'Martinez'
];

const prenoms = [
  'Jean', 'Pierre', 'Michel', 'Philippe', 'Alain', 'Nicolas', 'Christophe', 'Daniel', 'Jacques', 'Frédéric',
  'Marie', 'Nathalie', 'Isabelle', 'Catherine', 'Françoise', 'Monique', 'Sylvie', 'Martine', 'Nicole', 'Anne',
  'Sophie', 'Valérie', 'Sandrine', 'Véronique', 'Stéphanie', 'Christine', 'Patricia', 'Julie', 'Céline', 'Émilie'
];

const villes = [
  'Paris', 'Marseille', 'Lyon', 'Toulouse', 'Nice', 'Nantes', 'Strasbourg', 'Montpellier', 'Bordeaux', 'Lille',
  'Rennes', 'Reims', 'Le Havre', 'Saint-Étienne', 'Toulon', 'Grenoble', 'Dijon', 'Angers', 'Nîmes', 'Villeurbanne'
];

// Helper functions
const getRandomElement = (array) => array[Math.floor(Math.random() * array.length)];
const getRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const getRandomDate = (start, end) => new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));

// Generate a random address
const generateAddress = () => {
  const streetNumber = getRandomInt(1, 100);
  const streetNames = ['rue de la Paix', 'avenue des Champs-Élysées', 'boulevard Saint-Michel', 'rue de Rivoli', 'avenue Montaigne', 'rue du Faubourg Saint-Honoré'];
  const street = getRandomElement(streetNames);
  const city = getRandomElement(villes);
  const postalCode = getRandomInt(10000, 99999);
  return streetNumber + ' ' + street + ', ' + postalCode + ' ' + city;
};

// Generate a random phone number
const generatePhoneNumber = () => {
  return '0' + getRandomInt(6, 7) + getRandomInt(10000000, 99999999).toString().padStart(8, '0');
};

// Generate a random email
const generateEmail = (firstName, lastName) => {
  const domains = ['gmail.com', 'yahoo.fr', 'hotmail.com', 'outlook.fr', 'orange.fr', 'free.fr'];
  return firstName.toLowerCase() + '.' + lastName.toLowerCase() + '@' + getRandomElement(domains);
};

// Generate a random company email
const generateCompanyEmail = (firstName, lastName, company) => {
  return firstName.toLowerCase() + '.' + lastName.toLowerCase() + '@' + company.toLowerCase().replace(/\s+/g, '') + '.com';
};

// Seed the database
const seedDatabase = async () => {
  try {
    // Clear existing data
    await User.deleteMany({});
    await Client.deleteMany({});
    await Facture.deleteMany({});
    await Devis.deleteMany({});
    await Produit.deleteMany({});
    await Paiement.deleteMany({});

    console.log('Database cleared');

    // Create products
    const createdProducts = [];
    for (const product of produits) {
      const newProduct = new Produit({
        nom: product.nom,
        description: product.description,
        prix: product.prix,
        type: product.type
      });
      await newProduct.save();
      createdProducts.push(newProduct);
    }
    console.log('Created ' + createdProducts.length + ' products');

    // Create enterprises and their users
    const createdEnterprises = [];
    const createdVendeurs = [];
    const createdClients = [];

    for (let i = 0; i < entreprises.length; i++) {
      const enterprise = entreprises[i];

      // Create enterprise client
      const newClient = new Client({
        nom: enterprise.nom,
        email: 'contact@' + enterprise.nom.toLowerCase().replace(/\s+/g, '') + '.com',
        adresse: generateAddress(),
        telephone: generatePhoneNumber(),
        contact: 'Contact ' + enterprise.nom,
        secteur: enterprise.secteur,
        taille: enterprise.taille
      });
      await newClient.save();
      createdEnterprises.push(newClient);

      // Create enterprise user
      const hashedPassword = await bcrypt.hash('Entreprise123', 10);
      const newEnterpriseUser = new User({
        nom: enterprise.nom,
        email: 'admin@' + enterprise.nom.toLowerCase().replace(/\s+/g, '') + '.com',
        motDePasse: hashedPassword,
        role: 'ENTREPRISE',
        entrepriseId: newClient._id,
        adresse: newClient.adresse,
        telephone: newClient.telephone,
        contact: newClient.contact
      });
      await newEnterpriseUser.save();

      // Create 10 vendeurs for each enterprise
      for (let j = 0; j < 10; j++) {
        const firstName = getRandomElement(prenoms);
        const lastName = getRandomElement(noms);
        // Make email unique by adding enterprise index and vendeur index
        const vendeurEmail = firstName.toLowerCase() + '.' + lastName.toLowerCase() + '.' + j + '@' + enterprise.nom.toLowerCase().replace(/\s+/g, '') + '.com';

        const hashedPassword = await bcrypt.hash('Vendeur123', 10);
        const newVendeur = new User({
          nom: firstName + ' ' + lastName,
          email: vendeurEmail,
          motDePasse: hashedPassword,
          role: 'VENDEUR',
          adresse: generateAddress(),
          telephone: generatePhoneNumber(),
          contact: firstName + ' ' + lastName,
          createdBy: newEnterpriseUser._id
        });
        await newVendeur.save();
        createdVendeurs.push(newVendeur);
      }

      // Create 5-10 clients for each enterprise
      const numClients = getRandomInt(5, 10);
      for (let k = 0; k < numClients; k++) {
        const firstName = getRandomElement(prenoms);
        const lastName = getRandomElement(noms);
        // Make email unique by adding enterprise index, client index and a random number
        const clientEmail = firstName.toLowerCase() + '.' + lastName.toLowerCase() + '.' + i + '.' + k + '.' + getRandomInt(1000, 9999) + '@example.com';

        const newClientForEnterprise = new Client({
          nom: firstName + ' ' + lastName,
          email: clientEmail,
          adresse: generateAddress(),
          telephone: generatePhoneNumber(),
          contact: firstName + ' ' + lastName,
          secteur: getRandomElement(['Particulier', 'Professionnel', 'Association']),
          taille: getRandomElement(['Petite', 'Moyenne', 'Grande'])
        });
        await newClientForEnterprise.save();
        createdClients.push(newClientForEnterprise);

        // Create 2-5 invoices for each client
        const numInvoices = getRandomInt(2, 5);
        for (let l = 0; l < numInvoices; l++) {
          // Generate random invoice date within the last year
          const invoiceDate = getRandomDate(
            new Date(new Date().setFullYear(new Date().getFullYear() - 1)),
            new Date()
          );

          // Generate random invoice lines
          const numLines = getRandomInt(1, 5);
          const lignes = [];
          let total = 0;

          for (let m = 0; m < numLines; m++) {
            const randomProduct = getRandomElement(createdProducts);
            const quantity = getRandomInt(1, 5);
            const prixUnitaire = randomProduct.prix;
            const montantHT = prixUnitaire * quantity;
            const montantTTC = montantHT * (1 + 20/100); // 20% TVA
            total += montantHT;

            lignes.push({
              description: randomProduct.nom,
              quantite: quantity,
              prixUnitaire: prixUnitaire,
              montantHT: montantHT,
              montantTTC: montantTTC
            });
          }

          // Determine invoice status based on date
          let statut = 'DRAFT';
          if (invoiceDate < new Date(new Date().setDate(new Date().getDate() - 30))) {
            statut = getRandomElement(['PAID', 'PAID', 'PAID', 'CANCELED']); // 75% chance of being paid
          } else {
            statut = getRandomElement(['DRAFT', 'SENT', 'SENT', 'PAID']); // 25% chance of being paid
          }

          // Create invoice with a unique number
          const invoiceNumber = 'FACT-' + new Date().getFullYear() + '-' + String(i * 1000 + k * 100 + l).padStart(5, '0');
          const newInvoice = new Facture({
            numero: invoiceNumber,
            clientId: newClientForEnterprise._id,
            dateEmission: invoiceDate,
            lignes: lignes,
            notes: 'Facture générée automatiquement',
            statut: statut,
            total: total,
            tauxTVA: 20
          });
          await newInvoice.save();

          // Create payment if invoice is paid
          if (statut === 'PAID') {
            const paymentDate = new Date(invoiceDate);
            paymentDate.setDate(paymentDate.getDate() + getRandomInt(1, 15)); // Payment 1-15 days after invoice

            const newPayment = new Paiement({
              factureId: newInvoice._id,
              montant: total * 1.2, // Including VAT
              date: paymentDate,
              mode: getRandomElement(['Virement', 'Carte bancaire', 'Chèque', 'Espèces']),
              reference: 'PAY-' + new Date().getFullYear() + '-' + String(i * 1000 + k * 100 + l).padStart(5, '0')
            });
            await newPayment.save();
          }

          // Create quote for some clients (50% chance)
          if (Math.random() > 0.5) {
            const quoteDate = new Date(invoiceDate);
            quoteDate.setDate(quoteDate.getDate() - getRandomInt(5, 30)); // Quote before invoice

            // Determine quote status
            let quoteStatus = 'DRAFT';
            if (statut === 'PAID' || statut === 'SENT') {
              quoteStatus = 'ACCEPTED';
            } else if (Math.random() > 0.7) {
              quoteStatus = 'REJECTED';
            } else {
              quoteStatus = 'SENT';
            }

            const newQuote = new Devis({
              numéro: 'DEV-' + new Date().getFullYear() + '-' + String(i * 1000 + k * 100 + l).padStart(5, '0'),
              clientId: newClientForEnterprise._id,
              dateCréation: quoteDate,
              dateValidite: new Date(quoteDate.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days validity
              lignes: lignes,
              notes: 'Devis généré automatiquement',
              statut: quoteStatus,
              total: total,
              montantHT: total,
              montantTTC: total * 1.2,
              tauxTVA: 20
            });
            await newQuote.save();
          }
        }
      }
    }

    console.log('Created ' + createdEnterprises.length + ' enterprises');
    console.log('Created ' + createdVendeurs.length + ' vendeurs');
    console.log('Created ' + createdClients.length + ' clients');

    console.log('Database seeded successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

// Run the seeder
seedDatabase();
