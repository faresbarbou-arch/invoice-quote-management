const mongoose = require('mongoose');
const { Schema } = mongoose;

const parametresSchema = new Schema({
  defaultCurrency: { type: String, default: 'TND' },
  defaultTaxRate: { type: Number, default: 19 },

  emailSignature: { type: String, default: 'Cordialement,\nL\'équipe de Mon Entreprise' },

  invoicePrefix: { type: String, default: 'FACT-' },
  quotePrefix: { type: String, default: 'DEV-' },
  paymentDelay: { type: Number, default: 30 },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

parametresSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Parametres', parametresSchema);