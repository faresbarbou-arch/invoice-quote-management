const express = require('express');
const router = express.Router();
const User = require('../models/UserModel');
const { verifyToken } = require('../middleware/authMiddleware');

router.get('/', verifyToken, async (req, res) => {
  try {
    console.log('VendeurRoute accessed: GET /');
    console.log('User ID:', req.userId);
    console.log('User Role:', req.userRole);

    const currentUser = await User.findById(req.userId);
    if (!currentUser) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    console.log('Current user:', {
      nom: currentUser.nom,
      email: currentUser.email,
      role: currentUser.role,
      entreprise: currentUser.entreprise
    });

    let vendeurs = [];

    if (currentUser.role === 'RESPONSABLE') {
      vendeurs = await User.find({
        role: 'VENDEUR',
        entreprise: currentUser.entreprise
      }).select('-motDePasse'); // Exclure le mot de passe

      console.log(`Found ${vendeurs.length} vendeurs for responsable's entreprise`);
    } else if (currentUser.role === 'ADMIN') {
      vendeurs = await User.find({
        role: 'VENDEUR'
      }).select('-motDePasse');

      console.log(`Found ${vendeurs.length} vendeurs (admin view)`);
    } else {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const vendeursEnriches = vendeurs.map(vendeur => ({
      _id: vendeur._id,
      nom: vendeur.nom,
      prenom: vendeur.prenom || '',
      email: vendeur.email,
      telephone: vendeur.telephone || '',
      adresse: vendeur.adresse || '',
      dateCreation: vendeur.dateCreation,
      entreprise: vendeur.entreprise,
      actif: vendeur.abonnementActif || true
    }));

    console.log('Returning vendeurs:', vendeursEnriches.length);
    res.json(vendeursEnriches);

  } catch (error) {
    console.error('Erreur lors de la récupération des vendeurs:', error);
    res.status(500).json({ error: 'Erreur serveur lors de la récupération des vendeurs' });
  }
});

router.post('/', verifyToken, async (req, res) => {
  try {
    console.log('VendeurRoute accessed: POST /');

    const currentUser = await User.findById(req.userId);
    if (!currentUser || currentUser.role !== 'RESPONSABLE') {
      return res.status(403).json({ error: 'Seuls les responsables peuvent créer des vendeurs' });
    }

    const { nom, prenom, email, telephone, adresse, motDePasse } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Un utilisateur avec cet email existe déjà' });
    }

    const bcrypt = require('bcrypt');
    const hashedPassword = await bcrypt.hash(motDePasse, 10);

    const nouveauVendeur = new User({
      nom,
      prenom,
      email,
      telephone,
      adresse,
      motDePasse: hashedPassword,
      role: 'VENDEUR',
      entreprise: currentUser.entreprise,
      createdBy: currentUser._id,
      abonnementActif: true
    });

    await nouveauVendeur.save();

    const vendeurResponse = {
      _id: nouveauVendeur._id,
      nom: nouveauVendeur.nom,
      prenom: nouveauVendeur.prenom,
      email: nouveauVendeur.email,
      telephone: nouveauVendeur.telephone,
      adresse: nouveauVendeur.adresse,
      dateCreation: nouveauVendeur.dateCreation,
      entreprise: nouveauVendeur.entreprise,
      actif: nouveauVendeur.abonnementActif
    };

    console.log('Nouveau vendeur créé:', vendeurResponse);
    res.status(201).json(vendeurResponse);

  } catch (error) {
    console.error('Erreur lors de la création du vendeur:', error);
    res.status(500).json({ error: 'Erreur serveur lors de la création du vendeur' });
  }
});

module.exports = router;
