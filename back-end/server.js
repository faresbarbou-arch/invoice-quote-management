const express = require('express');
const app = express();
const cors = require('cors');
const path = require('path');
const { router: factureRoutes } = require('./routes/FactureRoute');
const clientRoutes = require('./routes/ClientRoute');
const templateRoutes = require('./routes/TemplateRoute');
const { router: notificationRoutes } = require('./routes/NotificationRoute');

const baseTemplateRoutes = require('./routes/BaseTemplateRoute');
const responsableTemplateRoutes = require('./routes/ResponsableTemplateRoute');
const entrepriseRoutes = require('./routes/EntrepriseRoute');
const parametresRoutes = require('./routes/ParametresRoute');
const profileRoutes = require('./routes/ProfileRoute');
const vendeurRoutes = require('./routes/VendeurRoute');
const analyticsRoutes = require('./routes/AnalyticsRoute');
const adminAnalyticsRoutes = require('./routes/AdminAnalyticsRoute');
const systemAnalyticsRoutes = require('./routes/SystemAnalyticsRoute');
const exportRoutes = require('./routes/ExportRoute');
const userMetricsRoutes = require('./routes/UserMetricsRoute');
const abonnementRoutes = require('./routes/AbonnementRoute');
const responsableEntrepriseRoutes = require('./routes/ResponsableEntrepriseRoute');
const livreurRoutes = require('./routes/LivreurRoute');
const bonLivraisonRoutes = require('./routes/BonLivraisonRoute');
const { initSubscriptionChecker } = require('./tasks/subscriptionStatusChecker');

require('./connectdb.js');
const initializeAdmin = async () => {
  try {
    const User = require('./models/UserModel');
    const bcrypt = require('bcrypt');
    const adminExists = await User.findOne({ email: 'admin@facturesapp.com' });

    if (adminExists) {
      console.log('L\'administrateur par défaut existe déjà');
      return;
    }
    const defaultAdmin = {
      nom: 'Administrateur',
      prenom: 'Système',
      email: 'admin@facturesapp.com',
      motDePasse: 'Admin123',
      role: 'ADMIN',
      nomEntreprise: 'Factures App',
      adresseEntreprise: 'Adresse du système',
      telephoneEntreprise: '0123456789',
      numeroFiscal: 'ADMIN001',
      dateCreation: new Date()
    };
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(defaultAdmin.motDePasse, salt);
    const newAdmin = new User({
      ...defaultAdmin,
      motDePasse: hashedPassword
    });
    await newAdmin.save();

    console.log('Administrateur par défaut créé avec succès');
  } catch (error) {
    console.error('Erreur lors de la création de l\'administrateur par défaut:', error);
  }
};
initializeAdmin();

app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['Content-Length', 'X-Requested-With'],
  credentials: true,
  maxAge: 86400,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));
app.use('/api/user', require('./routes/UserRoute.js'));
app.use('/api/produit', require('./routes/ProduitRoute.js'));
app.use('/api/devis', require('./routes/DevisRoute.js'));
app.use('/api/client', require('./routes/ClientRoute.js'));
app.use('/api/paiement', require('./routes/PaiementRoute.js'));
app.use('/api/auth', require('./routes/AuthRoute.js'));
app.use('/api', factureRoutes);
app.use('/api', clientRoutes);
app.use('/api', templateRoutes);
app.use('/api', notificationRoutes);

app.use('/api', baseTemplateRoutes);
app.use('/api', responsableTemplateRoutes);
app.use('/api', entrepriseRoutes);
app.use('/api', parametresRoutes);
app.use('/api', profileRoutes);
app.use('/api/vendeurs', vendeurRoutes);
app.use('/api', analyticsRoutes);
app.use('/api', adminAnalyticsRoutes);
app.use('/api', systemAnalyticsRoutes);
app.use('/api', exportRoutes);
app.use('/api', userMetricsRoutes);
app.use('/api/abonnements', abonnementRoutes);
app.use('/api', responsableEntrepriseRoutes);
app.use('/api', livreurRoutes);
app.use('/api', bonLivraisonRoutes);


app.use((req, res) => {
  console.log(`Route not found: ${req.method} ${req.url}`);
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  initSubscriptionChecker();
  console.log('Subscription status checker initialized');
});