/**
 * Database Population Script
 *
 * This script populates the MongoDB database with test data:
 * - 2 enterprises
 * - 4 vendors per enterprise (8 total)
 * - 5 clients
 * - 10 invoices with different statuses
 * - 8 quotes with different statuses
 * - All entities have accounts with passwords
 */

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/UserModel');
const Client = require('../models/ClientModel');
const Facture = require('../models/FactureModel');
const Devis = require('../models/DevisModel');
const Produit = require('../models/ProduitModel');

// Connect to MongoDB
require('../connectdb.js');

// Helper function to hash passwords
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};

// Helper function to generate a unique invoice number
const generateInvoiceNumber = async (prefix, count) => {
  const year = new Date().getFullYear().toString().slice(-2);
  return `${prefix}-${year}-${String(count).padStart(5, "0")}-${Math.floor(10000 + Math.random() * 90000)}`;
};

// Helper function to generate a unique quote number
const generateQuoteNumber = async (count) => {
  const prefix = 'DEV';
  const year = new Date().getFullYear().toString();
  const formattedNum = String(count).padStart(4, '0');
  return `${prefix}-${year}-${formattedNum}`;
};

// Helper function to generate random products
const generateProducts = (count, tva = 19) => {
  const products = [];
  for (let i = 1; i <= count; i++) {
    const quantite = Math.floor(1 + Math.random() * 5);
    const prixUnitaire = Math.floor(50 + Math.random() * 200);
    const montantHT = quantite * prixUnitaire;
    const montantTTC = montantHT * (1 + tva / 100);

    products.push({
      description: `Produit ${i}`,
      quantite: quantite,
      prixUnitaire: prixUnitaire,
      montantHT: montantHT,
      montantTTC: montantTTC
    });
  }
  return products;
};

// Helper function to get a random item from an array
const getRandomItem = (array) => {
  return array[Math.floor(Math.random() * array.length)];
};

// Helper function to get a random status
const getRandomInvoiceStatus = () => {
  const statuses = ['DRAFT', 'SENT', 'PAID', 'CANCELED'];
  return getRandomItem(statuses);
};

// Helper function to get a random quote status
const getRandomQuoteStatus = () => {
  const statuses = ['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED'];
  return getRandomItem(statuses);
};

// Helper function to get a random date within the last 6 months
const getRandomDate = () => {
  const now = new Date();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  return new Date(
    sixMonthsAgo.getTime() + Math.random() * (now.getTime() - sixMonthsAgo.getTime())
  );
};

// Main function to populate the database
const populateDatabase = async () => {
  try {
    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({ role: { $in: ['ENTREPRISE', 'VENDEUR'] } });
    await Client.deleteMany({});
    await Facture.deleteMany({});
    await Devis.deleteMany({});
    await Produit.deleteMany({});

    console.log('Creating enterprises, vendors, and clients...');

    // Create 5 clients
    const clients = [];
    for (let i = 1; i <= 5; i++) {
      const client = new Client({
        nom: `Client ${i}`,
        email: `client${i}@example.com`,
        telephone: `+216 9${Math.floor(1000000 + Math.random() * 9000000)}`,
        adresse: `Adresse Client ${i}, Tunis`,
        contact: `Contact ${i}`,
        createdAt: new Date()
      });
      await client.save();
      clients.push(client);
    }
    console.log(`Created ${clients.length} clients`);

    // Create 2 enterprises with 4 vendors each
    const enterprises = [];
    const vendors = [];

    for (let i = 1; i <= 2; i++) {
      // Create enterprise
      const enterpriseClient = clients[i - 1]; // Associate with first 2 clients

      const enterpriseUser = new User({
        nom: `Entreprise ${i}`,
        prenom: `Manager`,
        email: `entreprise${i}@example.com`,
        motDePasse: await hashPassword(`Entreprise${i}123`),
        role: 'ENTREPRISE',
        nomEntreprise: `Entreprise ${i} SARL`,
        adresseEntreprise: enterpriseClient.adresse,
        telephoneEntreprise: enterpriseClient.telephone,
        numeroFiscal: `ENT${i}${Math.floor(10000 + Math.random() * 90000)}`,
        entrepriseId: enterpriseClient._id,
        dateCreation: new Date()
      });

      await enterpriseUser.save();
      enterprises.push({ user: enterpriseUser, client: enterpriseClient });

      // Create 4 vendors for this enterprise
      for (let j = 1; j <= 4; j++) {
        const vendorNumber = (i - 1) * 4 + j;
        const vendorUser = new User({
          nom: `Vendeur ${vendorNumber}`,
          prenom: `Prénom ${vendorNumber}`,
          email: `vendeur${vendorNumber}@example.com`,
          motDePasse: await hashPassword(`Vendeur${vendorNumber}123`),
          role: 'VENDEUR',
          nomEntreprise: enterpriseUser.nomEntreprise,
          adresseEntreprise: enterpriseUser.adresseEntreprise,
          telephoneEntreprise: enterpriseUser.telephoneEntreprise,
          numeroFiscal: `VEN${vendorNumber}${Math.floor(10000 + Math.random() * 90000)}`,
          entrepriseId: enterpriseClient._id,
          dateCreation: new Date()
        });

        await vendorUser.save();
        vendors.push({ user: vendorUser, enterprise: enterprises[i - 1] });
      }
    }

    console.log(`Created ${enterprises.length} enterprises and ${vendors.length} vendors`);

    // Create 10 products
    const products = [];
    for (let i = 1; i <= 10; i++) {
      const product = new Produit({
        nom: `Produit ${i}`,
        description: `Description du produit ${i}`,
        prix: Math.floor(50 + Math.random() * 200),
        createdAt: new Date()
      });

      await product.save();
      products.push(product);
    }
    console.log(`Created ${products.length} products`);

    // Create 10 invoices with different statuses
    const invoices = [];
    const invoiceStatuses = ['DRAFT', 'SENT', 'PAID', 'CANCELED'];

    for (let i = 1; i <= 10; i++) {
      const vendor = getRandomItem(vendors);
      const client = getRandomItem(clients);
      const status = invoiceStatuses[i % invoiceStatuses.length]; // Distribute statuses evenly
      const invoiceDate = getRandomDate();

      const tva = 19;
      const lignes = generateProducts(Math.floor(1 + Math.random() * 4), tva);

      const invoice = new Facture({
        numero: await generateInvoiceNumber('INV', i),
        dateEmission: invoiceDate,
        dateEcheance: new Date(invoiceDate.getTime() + 30 * 24 * 60 * 60 * 1000), // +30 days
        clientId: client._id,
        lignes: lignes,
        statut: status,
        notes: `Notes pour la facture ${i}`,
        tauxTVA: tva,
        createdAt: invoiceDate
      });

      // Calculate total
      invoice.total = invoice.lignes.reduce((sum, item) => sum + (item.quantite * item.prixUnitaire), 0);

      await invoice.save();
      invoices.push(invoice);
    }
    console.log(`Created ${invoices.length} invoices`);

    // Create 8 quotes with different statuses
    const quotes = [];
    const quoteStatuses = ['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED'];

    for (let i = 1; i <= 8; i++) {
      const vendor = getRandomItem(vendors);
      const client = getRandomItem(clients);
      const status = quoteStatuses[i % quoteStatuses.length]; // Distribute statuses evenly
      const quoteDate = getRandomDate();

      const tva = 19;
      const lignes = generateProducts(Math.floor(1 + Math.random() * 4), tva);

      const quote = new Devis({
        numéro: await generateQuoteNumber(i),
        dateEmission: quoteDate,
        dateValidite: new Date(quoteDate.getTime() + 15 * 24 * 60 * 60 * 1000), // +15 days
        clientId: client._id,
        lignes: lignes,
        statut: status,
        notes: `Notes pour le devis ${i}`,
        tauxTVA: tva,
        montantHT: lignes.reduce((sum, item) => sum + item.montantHT, 0),
        montantTTC: lignes.reduce((sum, item) => sum + item.montantTTC, 0),
        createdAt: quoteDate
      });

      // Calculate total
      quote.total = quote.lignes.reduce((sum, item) => sum + (item.quantite * item.prixUnitaire), 0);

      await quote.save();
      quotes.push(quote);
    }
    console.log(`Created ${quotes.length} quotes`);

    // Print summary of created data with credentials
    console.log('\n=== DATABASE POPULATION SUMMARY ===\n');

    console.log('ENTERPRISES:');
    enterprises.forEach(e => {
      console.log(`- ${e.user.nomEntreprise} (${e.user.email}) - Password: Entreprise${e.user.nom.split(' ')[1]}123`);
    });

    console.log('\nVENDORS:');
    vendors.forEach(v => {
      console.log(`- ${v.user.nom} (${v.user.email}) - Password: Vendeur${v.user.nom.split(' ')[1]}123`);
    });

    console.log('\nCLIENTS:');
    clients.forEach(c => {
      console.log(`- ${c.nom} (${c.email})`);
    });

    console.log('\nINVOICES:');
    console.log(`- Total: ${invoices.length}`);
    const invoiceStatusCounts = invoices.reduce((acc, inv) => {
      acc[inv.statut] = (acc[inv.statut] || 0) + 1;
      return acc;
    }, {});
    Object.entries(invoiceStatusCounts).forEach(([status, count]) => {
      console.log(`  - ${status}: ${count}`);
    });

    console.log('\nQUOTES:');
    console.log(`- Total: ${quotes.length}`);
    const quoteStatusCounts = quotes.reduce((acc, q) => {
      acc[q.statut] = (acc[q.statut] || 0) + 1;
      return acc;
    }, {});
    Object.entries(quoteStatusCounts).forEach(([status, count]) => {
      console.log(`  - ${status}: ${count}`);
    });

    console.log('\nPRODUCTS:');
    console.log(`- Total: ${products.length}`);

    console.log('\nDatabase population completed successfully!');

  } catch (error) {
    console.error('Error populating database:', error);
  } finally {
    // Close the database connection
    mongoose.connection.close();
  }
};

// Run the population script
populateDatabase();
