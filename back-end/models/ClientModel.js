const mongoose = require('mongoose');
const { Schema } = mongoose;

const clientSchema = new Schema({
  nom: { type: String, required: true },
  adresse: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  contact: { type: String, required: true },
  telephone: { type: String },
  cin: { type: String, required: true, unique: true, index: true },

  logo: { type: String },

  vendeurId: { type: Schema.Types.ObjectId, ref: 'users' },
  responsables: [{ type: Schema.Types.ObjectId, ref: 'users' }],

  userId: { type: Schema.Types.ObjectId, ref: 'users' },

  actif: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Client', clientSchema);