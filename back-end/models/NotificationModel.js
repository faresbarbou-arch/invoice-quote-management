const mongoose = require('mongoose');
const { Schema } = mongoose;

const notificationSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['INFO', 'SUCCESS', 'WARNING', 'ERROR'],
    default: 'INFO'
  },
  read: {
    type: Boolean,
    default: false
  },
  relatedTo: {
    type: String,
    enum: ['DEVIS', 'FACTURE', 'PAIEMENT', 'CLIENT', 'SYSTEM'],
    default: 'SYSTEM'
  },
  relatedId: {
    type: Schema.Types.ObjectId,
    ref: 'Devis',
    required: false
  },
  link: {
    type: String,
    required: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
