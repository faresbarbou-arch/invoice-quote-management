const mongoose = require('mongoose');
const { Schema } = mongoose;

const templateSchema = new Schema({
    name: { type: String, required: true },
    type: { type: String, required: true, enum: ['facture', 'devis'] },
    layout: {
        type: String,
        enum: ['standard', 'moderne'],
        default: 'standard'
    },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

templateSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

templateSchema.pre('save', async function(next) {
  if (this.isDefault) {
    try {
      await this.constructor.updateMany(
        { type: this.type, _id: { $ne: this._id }, isDefault: true },
        { $set: { isDefault: false } }
      );

      if (this.type === 'Both') {
        await this.constructor.updateMany(
          { type: { $in: ['Facture', 'Devis'] }, isDefault: true },
          { $set: { isDefault: false } }
        );
      }

      if (this.type === 'Facture' || this.type === 'Devis') {
        await this.constructor.updateMany(
          { type: 'Both', isDefault: true },
          { $set: { isDefault: false } }
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

module.exports = mongoose.model('Template', templateSchema);