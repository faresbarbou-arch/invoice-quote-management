const mongoose = require('mongoose');
const { Schema } = mongoose;

const demandeRenouvellementSchema = new Schema({
  abonnementId: {
    type: Schema.Types.ObjectId,
    ref: 'Abonnement',
    required: true
  },
  responsableId: {
    type: Schema.Types.ObjectId,
    ref: 'users',
    required: true
  },

  dureeChoisie: {
    type: String,
    enum: ['10_MIN', '1_JOUR', '7_JOURS', '3_MOIS', '6_MOIS', '1_AN'],
    required: true
  },

  statut: {
    type: String,
    enum: ['EN_ATTENTE', 'APPROUVEE', 'REJETEE'],
    default: 'EN_ATTENTE'
  },

  dateCreation: {
    type: Date,
    default: Date.now
  },
  dateTraitement: {
    type: Date
  },

  commentaires: {
    type: String
  },

  traitePar: {
    type: Schema.Types.ObjectId,
    ref: 'users'
  },

  vuParAdmin: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

module.exports = mongoose.model('DemandeRenouvellement', demandeRenouvellementSchema);
