const mongoose = require('mongoose');
const { Schema } = mongoose;

// Schema for storing aggregated analytics data
const analyticsSchema = new Schema({
  // Time period this data represents
  period: {
    type: String,
    required: true,
    enum: ['daily', 'weekly', 'monthly', 'quarterly', 'yearly'],
  },
  
  // The date this data represents (start of period)
  date: {
    type: Date,
    required: true,
  },
  
  // Revenue metrics
  revenue: {
    total: { type: Number, default: 0 },
    byStatus: {
      paid: { type: Number, default: 0 },
      pending: { type: Number, default: 0 },
      overdue: { type: Number, default: 0 },
      canceled: { type: Number, default: 0 },
    },
  },
  
  // Invoice metrics
  invoices: {
    total: { type: Number, default: 0 },
    byStatus: {
      draft: { type: Number, default: 0 },
      sent: { type: Number, default: 0 },
      paid: { type: Number, default: 0 },
      canceled: { type: Number, default: 0 },
    },
  },
  
  // Quote metrics
  quotes: {
    total: { type: Number, default: 0 },
    byStatus: {
      draft: { type: Number, default: 0 },
      sent: { type: Number, default: 0 },
      accepted: { type: Number, default: 0 },
      rejected: { type: Number, default: 0 },
    },
  },
  
  // Client metrics
  clients: {
    total: { type: Number, default: 0 },
    new: { type: Number, default: 0 },
  },
  
  // Last updated timestamp
  updatedAt: { type: Date, default: Date.now },
});

// Compound index for efficient querying
analyticsSchema.index({ period: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Analytics', analyticsSchema);
