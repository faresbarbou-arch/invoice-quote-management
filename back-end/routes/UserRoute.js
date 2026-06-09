const express = require('express');
const router = express.Router();
const User = require('../models/UserModel');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const entrepriseService = require('../services/entrepriseService');

const JWT_SECRET = process.env.JWT_SECRET || 'votre-cle-secrete-pour-jwt';

const verifyAdminToken = (req, res, next) => {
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

      if (decoded.role !== 'ADMIN') {
        return res.status(200).json({
          redirect: true,
          message: 'Redirection vers votre tableau de bord',
          role: decoded.role
        });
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

router.post('/users', async (req, res) => {
    try {
        console.log('Request body:', req.body);
        const userData = req.body;

        const existingUser = await User.findOne({ email: userData.email });
        if (existingUser) {
            return res.status(400).json({ error: 'Cet email est déjà utilisé' });
        }

        if (userData.motDePasse) {
            const salt = await bcrypt.genSalt(10);
            userData.motDePasse = await bcrypt.hash(userData.motDePasse, salt);
        }

        if (userData.responsables) {
            if (Array.isArray(userData.responsables)) {
                userData.responsables = userData.responsables.filter(id => id);
            } else if (userData.responsables) {
                userData.responsables = [userData.responsables];
            } else {
                userData.responsables = [];
            }
        } else {
            userData.responsables = [];
        }

        console.log('Creating user with cleaned data:', userData);

        const newUser = new User(userData);
        const savedUser = await newUser.save();

        if (savedUser.role === 'RESPONSABLE') {
            try {
                console.log('Création d\'une entreprise pour le responsable:', savedUser._id);
                const entreprise = await entrepriseService.createOrUpdateEntreprise(userData, savedUser._id);
                console.log('Entreprise créée avec succès:', entreprise._id);
            } catch (entrepriseError) {
                console.error('Erreur lors de la création de l\'entreprise:', entrepriseError);
            }
        }

        const userResponse = savedUser.toObject();
        delete userResponse.motDePasse;

        res.status(201).json(userResponse);
    } catch (error) {
        console.error('Error adding user:', error.message);
        res.status(500).json({ error: 'Erreur lors de l\'ajout de l\'utilisateur', details: error.message });
    }
});

router.get('/users', verifyToken, async (req, res) => {
    try {
        console.log('Getting all users. Requested by:', req.userId, 'with role:', req.userRole);

        const users = await User.find().select('-motDePasse');

        console.log(`Found ${users.length} users`);

        res.status(200).json(users);
    } catch (error) {
        console.error('Error fetching users:', error.message);
        res.status(500).json({ error: 'Erreur lors de la récupération des utilisateurs' });
    }
});

router.get('/public/responsables', async (req, res) => {
    try {
        console.log('Getting all responsables for public access (signup)');

        const responsables = await User.find({ role: 'RESPONSABLE' }).select('-motDePasse');

        console.log(`Found ${responsables.length} responsables`);

        const simplifiedResponsables = responsables.map(responsable => ({
            _id: responsable._id,
            nom: responsable.nom,
            nomEntreprise: responsable.nomEntreprise || responsable.nom
        }));

        res.status(200).json(simplifiedResponsables);
    } catch (error) {
        console.error('Error fetching public responsables:', error.message);
        res.status(500).json({ error: 'Erreur lors de la récupération des responsables d\'entreprise' });
    }
});

router.get('/users/:id', verifyToken, async (req, res) => {
    try {
        console.log('Getting user by ID:', req.params.id, 'Requested by:', req.userId, 'with role:', req.userRole);

        const user = await User.findById(req.params.id).select('-motDePasse');
        if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

        console.log('Found user:', user.nom, user._id);
        res.status(200).json(user);
    } catch (error) {
        console.error('Error fetching user:', error.message);
        res.status(500).json({ error: 'Erreur lors de la récupération de l\'utilisateur' });
    }
});

router.get('/users/:id/with-password', verifyAdminToken, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
        console.log('User with password requested by admin');
        res.status(200).json(user);
    } catch (error) {
        console.error('Error fetching user with password:', error.message);
        res.status(500).json({ error: 'Erreur lors de la récupération de l\'utilisateur' });
    }
});

router.put('/users/:id', verifyToken, async (req, res) => {
    try {
        console.log('Updating user:', req.params.id, 'Requested by:', req.userId, 'with role:', req.userRole);

        const userData = req.body;
        console.log('Update data:', userData);

        if (userData.email) {
            const existingUser = await User.findOne({
                email: userData.email,
                _id: { $ne: req.params.id }
            });

            if (existingUser) {
                return res.status(400).json({ error: 'Cet email est déjà utilisé par un autre utilisateur' });
            }
        }

        if (userData.motDePasse) {
            const salt = await bcrypt.genSalt(10);
            userData.motDePasse = await bcrypt.hash(userData.motDePasse, salt);
        }

        if (userData.responsables) {
            if (Array.isArray(userData.responsables)) {
                userData.responsables = userData.responsables.filter(id => id);
            } else if (userData.responsables) {
                userData.responsables = [userData.responsables];
            } else {
                userData.responsables = [];
            }
        } else {
            userData.responsables = [];
        }

        console.log(`Updating user ${req.params.id} with cleaned data:`, userData);

        const user = await User.findByIdAndUpdate(
            req.params.id,
            userData,
            { new: true, runValidators: true }
        );

        if (!user) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }

        console.log('User updated successfully:', user.nom, user._id);

        if (user.role === 'RESPONSABLE') {
            try {
                console.log('Mise à jour de l\'entreprise pour le responsable:', user._id);
                const entreprise = await entrepriseService.createOrUpdateEntreprise(userData, user._id);
                console.log('Entreprise mise à jour avec succès:', entreprise._id);
            } catch (entrepriseError) {
                console.error('Erreur lors de la mise à jour de l\'entreprise:', entrepriseError);
            }
        }

        const userResponse = user.toObject();
        delete userResponse.motDePasse;

        res.status(200).json(userResponse);
    } catch (error) {
        console.error('Error updating user:', error.message);
        res.status(500).json({
            error: 'Erreur lors de la mise à jour de l\'utilisateur',
            details: error.message
        });
    }
});

router.delete('/users/:id', verifyToken, async (req, res) => {
    try {
        console.log('Deleting user:', req.params.id, 'Requested by:', req.userId, 'with role:', req.userRole);

        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

        console.log('User deleted successfully:', user.nom, user._id);
        res.status(204).send();
    } catch (error) {
        console.error('Error deleting user:', error.message);
        res.status(500).json({ error: 'Erreur lors de la suppression de l\'utilisateur' });
    }
});

module.exports = router;