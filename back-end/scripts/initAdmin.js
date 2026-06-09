const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/UserModel');
require('dotenv').config();

// Connexion à MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/facturesapp', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('MongoDB connected for admin initialization'))
.catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1);
});

// Informations de l'administrateur par défaut
const defaultAdmin = {
  nom: 'Administrateur',
  prenom: 'Système',
  email: 'admin@facturesapp.com',
  motDePasse: 'Admin123',
  role: 'ADMIN',
  nomEntreprise: 'Factures App',
  adresseEntreprise: 'Adresse du système',
  telephoneEntreprise: '0123456789',
  numeroFiscal: 'ADMIN001'
};

// Fonction pour créer l'administrateur par défaut
async function createDefaultAdmin() {
  try {
    // Vérifier si l'administrateur existe déjà
    const adminExists = await User.findOne({ email: defaultAdmin.email });
    
    if (adminExists) {
      console.log('L\'administrateur par défaut existe déjà');
      process.exit(0);
    }
    
    // Hasher le mot de passe
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(defaultAdmin.motDePasse, salt);
    
    // Créer le nouvel administrateur
    const newAdmin = new User({
      ...defaultAdmin,
      motDePasse: hashedPassword,
      dateCreation: new Date()
    });
    
    // Sauvegarder l'administrateur dans la base de données
    await newAdmin.save();
    
    console.log('Administrateur par défaut créé avec succès');
    process.exit(0);
  } catch (error) {
    console.error('Erreur lors de la création de l\'administrateur par défaut:', error);
    process.exit(1);
  }
}

// Exécuter la fonction
createDefaultAdmin();
