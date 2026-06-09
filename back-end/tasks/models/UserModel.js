const mongoose = require('mongoose');
const { Schema } = mongoose;

const userSchema = new Schema({
    nom: { type: String, required: true },
    prenom: { type: String }, // Champ prénom
    email: { type: String, required: true, unique: true },
    motDePasse: { type: String, required: true },
    role: { type: String, enum: ['ADMIN', 'RESPONSABLE', 'VENDEUR', 'CLIENT'], required: true },
    dateCreation: { type: Date, default: Date.now },
    profileImage: { type: String }, // Profile picture URL

    resetOTP: { type: String },
    resetOTPExpires: { type: Date },

    adresse: { type: String },
    telephone: { type: String },
    contact: { type: String },
    cin: { type: String }, // Numéro de Carte d'Identité Nationale pour les clients

    responsables: [{ type: Schema.Types.ObjectId, ref: 'users' }], // Relation 1,N avec Responsable d'entreprise (utilisateurs avec rôle RESPONSABLE)

    createdBy: { type: Schema.Types.ObjectId, ref: 'users' },

    abonnementActif: { type: Boolean, default: false },
    abonnementId: { type: Schema.Types.ObjectId, ref: 'Abonnement' }
});
const UserModel = mongoose.model('users',userSchema);
module.exports = UserModel;