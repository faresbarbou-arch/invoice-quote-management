const mongoose = require('mongoose');
const { Schema } = mongoose;

// Schema for storing top clients data
const topClientSchema = new Schema({
  // Time period this data represents
  period: {
    type: String,
    required: true,
    enum: ['monthly', 'quarterly', 'yearly', 'all-time'],
  },
  
  // The date this data represents (start of period)
  date: {
    type: Date,
    required: true,
  },
  
  // Array of top clients
  clients: [{
    clientId: { type: Schema.Types.ObjectId, ref: 'Client' },
    name: { type: String },
    revenue: { type: Number, default: 0 },
    invoiceCount: { type: Number, default: 0 },
    quoteCount: { type: Number, default: 0 },
    lastInvoiceDate: { type: Date },
  }],
  
  // Last updated timestamp
  updatedAt: { type: Date, default: Date.now },
});

// Schema for storing top products data
const topProductSchema = new Schema({
  // Time period this data represents
  period: {
    type: String,
    required: true,
    enum: ['monthly', 'quarterly', 'yearly', 'all-time'],
  },
  
  // The date this data represents (start of period)
  date: {
    type: Date,
    required: true,
  },
  
  // Array of top products
  products: [{
    productId: { type: Schema.Types.ObjectId, ref: 'Produit' },
    name: { type: String },
    quantity: { type: Number, default: 0 },
    revenue: { type: Number, default: 0 },
  }],
  
  // Last updated timestamp
  updatedAt: { type: Date, default: Date.now },
});

// Compound indices for efficient querying
topClientSchema.index({ period: 1, date: 1 }, { unique: true });
topProductSchema.index({ period: 1, date: 1 }, { unique: true });

const TopClients = mongoose.model('TopClients', topClientSchema);
const TopProducts = mongoose.model('TopProducts', topProductSchema);

module.exports = { TopClients, TopProducts };
