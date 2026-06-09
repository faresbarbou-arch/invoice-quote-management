const mongoose = require('mongoose');
const { Schema } = mongoose;

const responsableTemplateSchema = new Schema({
    entrepriseId: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    factureTemplate: {
        baseTemplateId: { type: Schema.Types.ObjectId, ref: 'BaseTemplate', required: true },
        color: { type: String, default: '#f57c00' }, // Primary color
        logo: { type: String, default: null }, // Logo file path
        isActive: { type: Boolean, default: true }
    },

    devisTemplate: {
        baseTemplateId: { type: Schema.Types.ObjectId, ref: 'BaseTemplate', required: true },
        color: { type: String, default: '#f57c00' }, // Primary color
        logo: { type: String, default: null }, // Logo file path
        isActive: { type: Boolean, default: true }
    },



    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

responsableTemplateSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

responsableTemplateSchema.index({ entrepriseId: 1 });

module.exports = mongoose.model('ResponsableTemplate', responsableTemplateSchema);
