/**
 * Database Verification Script
 * 
 * This script verifies the data in the MongoDB database
 */

const mongoose = require('mongoose');
const User = require('../models/UserModel');
const Client = require('../models/ClientModel');
const Facture = require('../models/FactureModel');
const Devis = require('../models/DevisModel');
const Produit = require('../models/ProduitModel');

// Connect to MongoDB
require('../connectdb.js');

const verifyDatabase = async () => {
  try {
    console.log('\n=== DATABASE VERIFICATION ===\n');
    
    // Count users by role
    const adminCount = await User.countDocuments({ role: 'ADMIN' });
    const enterpriseCount = await User.countDocuments({ role: 'ENTREPRISE' });
    const vendorCount = await User.countDocuments({ role: 'VENDEUR' });
    
    console.log('USERS:');
    console.log(`- Admins: ${adminCount}`);
    console.log(`- Enterprises: ${enterpriseCount}`);
    console.log(`- Vendors: ${vendorCount}`);
    
    // Count clients
    const clientCount = await Client.countDocuments();
    console.log(`\nCLIENTS: ${clientCount}`);
    
    // Count invoices by status
    const invoiceCount = await Facture.countDocuments();
    const draftInvoices = await Facture.countDocuments({ statut: 'DRAFT' });
    const sentInvoices = await Facture.countDocuments({ statut: 'SENT' });
    const paidInvoices = await Facture.countDocuments({ statut: 'PAID' });
    const canceledInvoices = await Facture.countDocuments({ statut: 'CANCELED' });
    
    console.log('\nINVOICES:');
    console.log(`- Total: ${invoiceCount}`);
    console.log(`- Draft: ${draftInvoices}`);
    console.log(`- Sent: ${sentInvoices}`);
    console.log(`- Paid: ${paidInvoices}`);
    console.log(`- Canceled: ${canceledInvoices}`);
    
    // Count quotes by status
    const quoteCount = await Devis.countDocuments();
    const draftQuotes = await Devis.countDocuments({ statut: 'DRAFT' });
    const sentQuotes = await Devis.countDocuments({ statut: 'SENT' });
    const acceptedQuotes = await Devis.countDocuments({ statut: 'ACCEPTED' });
    const rejectedQuotes = await Devis.countDocuments({ statut: 'REJECTED' });
    
    console.log('\nQUOTES:');
    console.log(`- Total: ${quoteCount}`);
    console.log(`- Draft: ${draftQuotes}`);
    console.log(`- Sent: ${sentQuotes}`);
    console.log(`- Accepted: ${acceptedQuotes}`);
    console.log(`- Rejected: ${rejectedQuotes}`);
    
    // Count products
    const productCount = await Produit.countDocuments();
    console.log(`\nPRODUCTS: ${productCount}`);
    
    // Get a sample invoice
    const sampleInvoice = await Facture.findOne().populate('clientId');
    console.log('\nSAMPLE INVOICE:');
    console.log(`- Number: ${sampleInvoice.numero}`);
    console.log(`- Client: ${sampleInvoice.clientId.nom}`);
    console.log(`- Status: ${sampleInvoice.statut}`);
    console.log(`- Total: ${sampleInvoice.total}`);
    console.log(`- Line Items: ${sampleInvoice.lignes.length}`);
    
    // Get a sample quote
    const sampleQuote = await Devis.findOne().populate('clientId');
    console.log('\nSAMPLE QUOTE:');
    console.log(`- Number: ${sampleQuote.numéro}`);
    console.log(`- Client: ${sampleQuote.clientId.nom}`);
    console.log(`- Status: ${sampleQuote.statut}`);
    console.log(`- Total: ${sampleQuote.total}`);
    console.log(`- Line Items: ${sampleQuote.lignes.length}`);
    
    console.log('\nDatabase verification completed successfully!');
  } catch (error) {
    console.error('Error verifying database:', error);
  } finally {
    // Close the database connection
    mongoose.connection.close();
  }
};

// Run the verification script
verifyDatabase();
