const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'votre-cle-secrete-pour-jwt';

const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token non fourni' });
    }

    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(401).json({ error: 'Token invalide' });
      }

      req.userId = decoded.userId;
      req.userRole = decoded.role;
      next();
    });
  } catch (error) {
    console.error('Erreur lors de la vérification du token:', error.message);
    res.status(500).json({ error: 'Erreur serveur lors de la vérification du token' });
  }
};

const isAdmin = (req, res, next) => {
  if (req.userRole !== 'ADMIN') {
    return res.status(200).json({
      redirect: true,
      message: 'Redirection vers votre tableau de bord',
      role: req.userRole
    });
  }
  next();
};

const isVendeur = (req, res, next) => {
  if (req.userRole !== 'VENDEUR' && req.userRole !== 'ADMIN') {
    return res.status(200).json({
      redirect: true,
      message: 'Redirection vers votre tableau de bord',
      role: req.userRole
    });
  }
  next();
};

const isResponsable = (req, res, next) => {
  if (req.userRole !== 'RESPONSABLE' && req.userRole !== 'ADMIN') {
    return res.status(200).json({
      redirect: true,
      message: 'Redirection vers votre tableau de bord',
      role: req.userRole
    });
  }
  next();
};

const isClient = (req, res, next) => {
  if (req.userRole !== 'CLIENT') {
    return res.status(200).json({
      redirect: true,
      message: 'Redirection vers votre tableau de bord',
      role: req.userRole
    });
  }
  next();
};

const hasActiveSubscription = async (req, res, next) => {
  try {
    if (req.userRole === 'ADMIN') {
      return next();
    }

    if (req.userRole === 'RESPONSABLE') {
      const User = require('../models/UserModel');
      const Abonnement = require('../models/AbonnementModel');

      const user = await User.findById(req.userId);

      if (!user) {
        return res.status(404).json({ message: 'Utilisateur non trouvé' });
      }

      if (!user.abonnementId) {
        return res.status(403).json({
          message: 'Vous n\'avez pas d\'abonnement actif. Veuillez contacter l\'administrateur pour activer votre compte.',
          subscriptionRequired: true,
          noSubscription: true
        });
      }

      if (!user.abonnementActif) {
        return res.status(403).json({
          message: 'Votre abonnement n\'est pas actif. Veuillez contacter l\'administrateur.',
          subscriptionRequired: true,
          subscriptionInactive: true
        });
      }

      if (user.abonnementId) {
        const abonnement = await Abonnement.findById(user.abonnementId);

        console.log('Vérification de l\'abonnement pour l\'utilisateur:', req.userId);
        console.log('Abonnement trouvé:', abonnement ? 'Oui' : 'Non');

        if (abonnement) {
          console.log('Statut de l\'abonnement:', abonnement.statut);
          console.log('Date de fin:', abonnement.dateFin);
          console.log('Date actuelle:', new Date());
          console.log('Durée de l\'abonnement:', abonnement.duree);

          const diffTime = new Date(abonnement.dateFin) - new Date();
          const diffMinutes = Math.floor(diffTime / (1000 * 60));
          console.log('Minutes restantes:', diffMinutes);

          const isExpired = abonnement.duree === '30_MIN'
            ? diffMinutes < -1 // Tolérance de 1 minute pour les abonnements de 30 minutes
            : abonnement.dateFin < new Date();

          if (!abonnement || abonnement.statut !== 'ACTIF' || isExpired) {
            console.log('Abonnement expiré ou inactif');

            if (abonnement.duree !== '30_MIN') {
              await User.findByIdAndUpdate(req.userId, { abonnementActif: false });
            }

            if (abonnement.duree === '30_MIN') {
              console.log('Abonnement de 30 minutes, on laisse passer avec avertissement');
              next();
              return;
            }

            return res.status(403).json({
              message: 'Votre abonnement a expiré. Veuillez contacter l\'administrateur pour le renouveler.',
              subscriptionExpired: true
            });
          }
        } else {
          console.log('Aucun abonnement trouvé pour l\'utilisateur:', req.userId);
          return res.status(403).json({
            message: 'Aucun abonnement trouvé. Veuillez contacter l\'administrateur.',
            subscriptionRequired: true,
            noSubscription: true
          });
        }
      }
    }

    next();
  } catch (error) {
    console.error('Erreur lors de la vérification de l\'abonnement:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la vérification de l\'abonnement' });
  }
};

module.exports = {
  verifyToken,
  isAdmin,
  isVendeur,
  isResponsable,
  isClient,
  hasActiveSubscription
};
