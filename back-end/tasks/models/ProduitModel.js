const mongoose = require('mongoose');
const { Schema } = mongoose;

const produitSchema = new Schema({
    nom: { type: String, required: true },
    description: { type: String },
    descriptionDetaille: { type: String },
    prix: { type: Number, required: true },
    imageUrl: { type: String },
    category: {
        type: String,
        enum: ['Service', 'Produit physique', 'Logiciel', 'Abonnement', 'Formation', 'Non classé'],
        default: 'Non classé'
    },
    unite: { type: String, default: 'unité' },

    gestionStock: { type: Boolean, default: false },
    quantiteStock: { type: Number, default: 0 },
    seuilAlerte: { type: Number, default: 5 },

    statistiques: {
        nombreVentes: { type: Number, default: 0 },
        chiffreAffaires: { type: Number, default: 0 }
    },

    dateCreation: { type: Date, default: Date.now },
    dateMiseAJour: { type: Date, default: Date.now }
}, { timestamps: true });

produitSchema.pre('save', function(next) {
    this.dateMiseAJour = Date.now();
    next();
});

module.exports = mongoose.model('Produit', produitSchema);