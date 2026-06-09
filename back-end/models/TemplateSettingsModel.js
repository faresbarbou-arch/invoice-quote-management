const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const templateSettingsSchema = new Schema({
    color: {
        type: String,
        default: '#e91e63' // Default pink color
    },
    logo: {
        type: String,
        default: null
    },
    type: {
        type: String,
        enum: ['facture', 'devis'],
        default: 'facture'
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Middleware pour mettre à jour automatiquement la date de modification
templateSettingsSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('TemplateSettings', templateSettingsSchema);
