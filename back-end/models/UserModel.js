const mongoose = require('mongoose');
const { Schema } = mongoose;

const userSchema = new Schema({
    nom: { type: String, required: true },
    prenom: { type: String },
    email: { type: String, required: true, unique: true },
    motDePasse: { type: String, required: true },
    role: { type: String, enum: ['ADMIN', 'RESPONSABLE', 'VENDEUR', 'CLIENT'], required: true },
    dateCreation: { type: Date, default: Date.now },
    profileImage: { type: String },

    resetOTP: { type: String },
    resetOTPExpires: { type: Date },

    adresse: { type: String },
    telephone: { type: String },
    contact: { type: String },
    cin: { type: String },
    actif: { type: Boolean, default: true },

    responsables: [{ type: Schema.Types.ObjectId, ref: 'users' }],
    vendeurId: { type: Schema.Types.ObjectId, ref: 'users' },

    createdBy: { type: Schema.Types.ObjectId, ref: 'users' },
    entreprise: { type: Schema.Types.ObjectId, ref: 'Entreprise' },

    clientId: { type: Schema.Types.ObjectId, ref: 'Client' },

    abonnementActif: { type: Boolean, default: false },
    abonnementId: { type: Schema.Types.ObjectId, ref: 'Abonnement' }
});
const UserModel = mongoose.model('users',userSchema);
module.exports = UserModel;