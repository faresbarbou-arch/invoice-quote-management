const mongoose = require('mongoose');
const { Schema } = mongoose;

const clientSchema = new Schema({
  nom: { type: String, required: true },
  adresse: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true }, // Ajout de la contrainte d'unicité
  contact: { type: String, required: true },
  telephone: { type: String }, // Ajout du champ téléphone
  cin: { type: String, required: true, unique: true, index: true }, // Numéro de Carte d'Identité Nationale

  logo: { type: String }, // URL to stored image

  vendeurId: { type: Schema.Types.ObjectId, ref: 'users' },

  responsables: [{ type: Schema.Types.ObjectId, ref: 'users' }],

  actif: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Client', clientSchema);