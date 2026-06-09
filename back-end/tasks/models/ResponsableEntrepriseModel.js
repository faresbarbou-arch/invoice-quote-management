const mongoose = require('mongoose');
const { Schema } = mongoose;

const responsableEntrepriseSchema = new Schema({
  nom: { type: String, required: true },
  raisonSociale: { type: String },
  numeroFiscal: { type: String }, // Numéro fiscal (required in the form)

  adresse: { type: String }, // Adresse de l'entreprise (required in the form)
  pays: { type: String, default: 'France' },
  telephone: { type: String }, // Téléphone de l'entreprise (required in the form)
  email: { type: String },

  prefixeFacture: { type: String, default: 'FACT-' },
  prefixeDevis: { type: String, default: 'DEV-' },
  prochainNumeroFacture: { type: Number, default: 1 },
  prochainNumeroDevis: { type: Number, default: 1 },
  tauxTVA: { type: Number, default: 20 },
  delaiPaiement: { type: Number, default: 30 },

  couleurPrincipale: { type: String, default: '#1976D2' },
  logo: { type: String },

  createdAt: { type: Date, default: Date.now },
  createdBy: { type: Schema.Types.ObjectId, ref: 'users' },
  responsableId: { type: Schema.Types.ObjectId, ref: 'users' }
});

module.exports = mongoose.model('ResponsableEntreprise', responsableEntrepriseSchema);
