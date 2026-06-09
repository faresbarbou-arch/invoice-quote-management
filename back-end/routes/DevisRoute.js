const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const Devis = require('../models/DevisModel');
const User = require('../models/UserModel');
const Client = require('../models/ClientModel');
const PDFDocument = require('pdfkit');
const dotenv = require('dotenv');
const { renderTTNDocument } = require('../utils/ttnRenderer');

dotenv.config();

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

router.use((req, res, next) => {
  console.log(`DevisRoute accessed: ${req.method} ${req.url}`);
  next();
});

const generateDevisNumber = async () => {
  try {
    const Entreprise = require('../models/EntrepriseModel');
    const entreprise = await Entreprise.findOne();

    const prefix = entreprise?.prefixeDevis || "DEV-";
    const nextNum = entreprise?.prochainNumeroDevis || 1;
    const date = new Date();
    const year = date.getFullYear().toString();

    const formattedNum = String(nextNum).padStart(4, '0');
    const numero = `${prefix}${year}-${formattedNum}`;

    const existingDevis = await Devis.findOne({ numéro: numero });
    if (existingDevis) {
      if (entreprise) {
        entreprise.prochainNumeroDevis = nextNum + 1;
        await entreprise.save();
      }
      return generateDevisNumber();
    }

    if (entreprise) {
      entreprise.prochainNumeroDevis = nextNum + 1;
      await entreprise.save();
      console.log(`Prochain numéro de devis mis à jour: ${entreprise.prochainNumeroDevis}`);
    }

    return numero;
  } catch (error) {
    console.error("Erreur lors de la génération du numéro de devis:", error);
    const date = new Date();
    const year = date.getFullYear().toString();
    const count = await Devis.countDocuments();
    return `DEV-${year}-${String(count + 1).padStart(4, '0')}`;
  }
};

router.post('/demande', verifyToken, async (req, res) => {
  try {
    console.log('Creating new devis request with data:', req.body);

    if (req.userRole !== 'CLIENT') {
      return res.status(403).json({
        message: 'Seuls les clients peuvent créer des demandes de devis'
      });
    }

    const numeroDevis = await generateDevisNumber();

    const devis = new Devis({
      ...req.body,
      numéro: numeroDevis,
      dateCréation: new Date(),
      statut: 'WAITING_APPROVAL',
      estDemandeClient: true,
      clientId: req.body.clientId || req.userId,
      total: 0
    });

    await devis.save();
    console.log("Demande de devis created successfully:", devis);

    res.status(201).json(devis);
  } catch (error) {
    console.error('Error creating devis request:', error);
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        message: 'Erreur de validation',
        errors
      });
    }
    res.status(400).json({
      message: 'Erreur lors de la création de la demande de devis',
      error: error.message
    });
  }
});

router.get('/demandes', verifyToken, async (req, res) => {
  try {
    if (req.userRole !== 'VENDEUR' && req.userRole !== 'RESPONSABLE') {
      return res.status(403).json({
        message: 'Accès refusé'
      });
    }

    let query = { estDemandeClient: true };

    if (req.userRole === 'VENDEUR') {
      const clients = await Client.find({ vendeurId: req.userId });
      const clientIds = clients.map(client => client._id);

      query.clientId = { $in: clientIds };
    }

    if (req.userRole === 'RESPONSABLE') {
      const responsableUser = await User.findById(req.userId);
      const vendeurs = await User.find({
        role: 'VENDEUR',
        entreprise: responsableUser.entreprise
      });
      const vendeurIds = vendeurs.map(vendeur => vendeur._id);

      const clients = await Client.find({ vendeurId: { $in: vendeurIds } });
      const clientIds = clients.map(client => client._id);

      query.clientId = { $in: clientIds };
    }

    const demandes = await Devis.find(query).populate('clientId');
    console.log(`Returning ${demandes.length} devis requests`);

    res.json(demandes);
  } catch (error) {
    console.error('Error fetching devis requests:', error);
    res.status(500).json({
      message: 'Erreur lors de la récupération des demandes de devis',
      error: error.message
    });
  }
});

router.patch('/:id/valider', verifyToken, async (req, res) => {
  try {
    if (req.userRole !== 'RESPONSABLE') {
      return res.status(403).json({
        message: 'Seuls les responsables peuvent valider les demandes de devis'
      });
    }

    const devis = await Devis.findById(req.params.id);
    if (!devis) {
      return res.status(404).json({ message: 'Devis non trouvé' });
    }

    devis.statut = 'APPROVED_INTERNAL';
    devis.validationResponsable = {
      statut: 'APPROVED',
      date: new Date(),
      commentaires: req.body.commentaires || '',
      validéPar: req.userId
    };
    devis.responsableId = req.userId;

    await devis.save();

    res.json(devis);
  } catch (error) {
    console.error('Error validating devis request:', error);
    res.status(500).json({
      message: 'Erreur lors de la validation de la demande de devis',
      error: error.message
    });
  }
});

router.patch('/:id/rejeter', verifyToken, async (req, res) => {
  try {
    if (req.userRole !== 'RESPONSABLE') {
      return res.status(403).json({
        message: 'Seuls les responsables peuvent rejeter les demandes de devis'
      });
    }

    const devis = await Devis.findById(req.params.id);
    if (!devis) {
      return res.status(404).json({ message: 'Devis non trouvé' });
    }

    devis.statut = 'REJECTED';
    devis.validationResponsable = {
      statut: 'REJECTED',
      date: new Date(),
      commentaires: req.body.commentaires || '',
      validéPar: req.userId
    };
    devis.responsableId = req.userId;

    await devis.save();

    res.json(devis);
  } catch (error) {
    console.error('Error rejecting devis request:', error);
    res.status(500).json({
      message: 'Erreur lors du rejet de la demande de devis',
      error: error.message
    });
  }
});

router.post('/', verifyToken, async (req, res) => {
  try {
    console.log('Creating new devis with data:', req.body);

    if (req.userRole === 'RESPONSABLE') {
      console.log('RESPONSABLE creating a devis, setting vendeurId to user ID:', req.userId);
      req.body.vendeurId = req.userId;
      req.body.responsableId = req.userId;
    }

    if (req.userRole === 'VENDEUR') {
      const User = require('../models/UserModel');
      const vendeurUser = await User.findById(req.userId);
      if (vendeurUser && vendeurUser.responsables && vendeurUser.responsables.length > 0) {
        req.body.responsableId = vendeurUser.responsables[0];
        console.log('VENDEUR creating a devis, setting responsableId to:', req.body.responsableId);
      }
    }

    const mongoose = require('mongoose');
    if (req.body.clientId) {
      let clientIdToUse;

      if (typeof req.body.clientId === 'object' && req.body.clientId._id) {
        clientIdToUse = req.body.clientId._id;
      } else if (typeof req.body.clientId === 'string') {
        clientIdToUse = req.body.clientId;
      } else {
        clientIdToUse = req.body.clientId;
      }

      console.log("Normalized clientId:", clientIdToUse);

      const Client = require('../models/ClientModel');
      const client = await Client.findById(clientIdToUse);
      if (client) {
        console.log("Client found:", client);

        req.body.clientId = new mongoose.Types.ObjectId(clientIdToUse);
        console.log("Final clientId for devis:", req.body.clientId);

        const User = require('../models/UserModel');
        const enterpriseUsers = await User.find({
          role: 'ENTREPRISE',
          $or: [
            { entrepriseId: req.body.clientId },
            { email: client.email }
          ]
        });

        console.log(`Found ${enterpriseUsers.length} enterprise users associated with this client`);

        if (enterpriseUsers.length === 0) {
          const userWithSameEmail = await User.findOne({
            role: 'ENTREPRISE',
            email: client.email
          });

          if (userWithSameEmail) {
            console.log(`Found enterprise user with matching email: ${userWithSameEmail.email}`);
            userWithSameEmail.entrepriseId = client._id;
            await userWithSameEmail.save();
            console.log(`Updated enterprise user with client ID: ${client._id}`);
          } else {
            console.log(`No enterprise user found with email: ${client.email}`);
          }
        }
      } else {
        console.log(`Client with ID ${clientIdToUse} not found`);
      }
    }

    if (!req.body.numéro) {
      req.body.numéro = await generateDevisNumber();
      console.log(`Numéro de devis généré: ${req.body.numéro}`);
    } else {
      const existingDevis = await Devis.findOne({ numéro: req.body.numéro });
      if (existingDevis) {
        req.body.numéro = await generateDevisNumber();
        console.log(`Numéro de devis existant, généré un nouveau: ${req.body.numéro}`);
      }
    }

    const devis = new Devis({
      ...req.body,
      dateCréation: req.body.dateCréation || new Date(),
      vendeurId: req.userId
    });

    await devis.save();
    console.log("Devis created successfully:", devis);

    let clientName = 'Client inconnu';
    if (devis.clientId) {
      const client = await Client.findById(devis.clientId);
      if (client) {
        clientName = client.nom;
      }
    }



    res.status(201).json(devis);
  } catch (error) {
    console.error('Error creating devis:', error);
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        message: 'Erreur de validation',
        errors
      });
    }
    res.status(400).json({
      message: 'Erreur lors de la création du devis',
      error: error.message
    });
  }
});

const filterByEntreprise = async (req, res, next) => {
  try {
    if (req.userRole === 'RESPONSABLE') {
      const User = require('../models/UserModel');
      const Client = require('../models/ClientModel');
      const mongoose = require('mongoose');

      const user = await User.findById(req.userId);
      console.log('User found:', user);

      const vendeurs = await User.find({
        role: 'VENDEUR',
        entreprise: user.entreprise
      });
      console.log(`Found ${vendeurs.length} vendeurs associated with this RESPONSABLE user`);

      const vendeurIds = vendeurs.map(v => v._id);
      req.vendeurIds = vendeurIds;

      if (user && user.entrepriseId) {
        const client = await Client.findById(user.entrepriseId);
        if (client) {
          req.entrepriseId = user.entrepriseId;
          console.log('Using entrepriseId from user:', req.entrepriseId);
          console.log('Client found:', client);

          const devis = await Devis.find({
            clientId: new mongoose.Types.ObjectId(user.entrepriseId)
          });
          console.log(`Found ${devis.length} quotes for client ID ${user.entrepriseId}`);

          if (vendeurIds.length > 0) {
            const vendeurDevis = await Devis.find({
              vendeurId: { $in: vendeurIds }
            });
            console.log(`Found ${vendeurDevis.length} quotes created by vendeurs associated with this ENTREPRISE`);
          }

          if (devis.length === 0) {
            const allDevis = await Devis.find();
            console.log(`Total quotes in system: ${allDevis.length}`);

            if (allDevis.length > 0) {
              console.log('Sample quote clientId:', allDevis[0].clientId);

              const matchingDevis = allDevis.filter(d =>
                d.clientId && d.clientId.toString() === user.entrepriseId.toString()
              );
              console.log(`Found ${matchingDevis.length} matching quotes by string comparison`);

              if (matchingDevis.length > 0) {
                console.log('First matching quote:', matchingDevis[0]);
              }
            }
          }
        } else {
          console.log(`Client with ID ${user.entrepriseId} not found`);

          const clientByEmail = await Client.findOne({ email: user.email });
          if (clientByEmail) {
            req.entrepriseId = clientByEmail._id;
            console.log('Found client by email:', clientByEmail._id);

            await User.findByIdAndUpdate(user._id, { entrepriseId: clientByEmail._id });
            console.log('Updated user with entrepriseId from email match:', clientByEmail._id);
          }
        }
      } else {
        const client = await Client.findOne({ email: user.email });
        if (client) {
          req.entrepriseId = client._id;
          console.log('Found client by email:', client._id);

          await User.findByIdAndUpdate(user._id, { entrepriseId: client._id });
          console.log('Updated user with entrepriseId:', client._id);
        } else {
          console.log('No client found for user with email:', user.email);

          const newClient = new Client({
            nom: user.nomEntreprise || user.nom,
            adresse: user.adresseEntreprise || user.adresse || 'Adresse non spécifiée',
            email: user.email,
            contact: user.contact || user.nom
          });

          await newClient.save();
          console.log('Created new client for user:', newClient);

          await User.findByIdAndUpdate(user._id, { entrepriseId: newClient._id });
          req.entrepriseId = newClient._id;
          console.log('Updated user with new entrepriseId:', newClient._id);
        }
      }
    }
    next();
  } catch (error) {
    console.error('Erreur lors du filtrage par entreprise:', error);
    next();
  }
};

router.get('/', verifyToken, filterByEntreprise, async (req, res) => {
  try {
    let query = {};

    if (req.userRole === 'RESPONSABLE') {
      console.log("Filtering quotes for responsable ID:", req.userId);

      const User = require('../models/UserModel');
      const mongoose = require('mongoose');

      const responsableUser = await User.findById(req.userId);
      const vendeurs = await User.find({
        role: 'VENDEUR',
        entreprise: responsableUser.entreprise
      });

      const vendeurIds = vendeurs.map(v => v._id);
      console.log('Found vendeurs for responsable:', vendeurIds);

      let orConditions = [
        { vendeurId: new mongoose.Types.ObjectId(req.userId) },
        { responsableId: new mongoose.Types.ObjectId(req.userId) }
      ];

      if (vendeurIds.length > 0) {
        orConditions.push({ vendeurId: { $in: vendeurIds } });
      }

      if (orConditions.length > 0) {
        query = { $or: orConditions };
        console.log("Using combined query for RESPONSABLE user:", JSON.stringify(query));
      } else {
        console.log('No conditions found for responsable, returning empty result');
        return res.status(200).json([]);
      }
    }

    const devis = await Devis.find(query).populate('clientId');
    console.log(`Returning ${devis.length} quotes to client`);
    res.json(devis);
  } catch (error) {
    console.error('Error fetching devis:', error);
    res.status(500).json({
      message: 'Erreur lors de la récupération des devis',
      error: error.message
    });
  }
});

router.get('/:id', verifyToken, filterByEntreprise, async (req, res) => {
  try {
    const devis = await Devis.findById(req.params.id).populate('clientId');
    if (!devis) {
      return res.status(404).json({ message: 'Devis non trouvé' });
    }


    res.json(devis);
  } catch (error) {
    console.error('Error fetching devis by ID:', error);
    res.status(500).json({
      message: 'Erreur lors de la récupération du devis',
      error: error.message
    });
  }
});

router.put('/:id/status', verifyToken, async (req, res) => {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ message: 'Le statut est requis' });
    }

    const validStatuses = ['DRAFT', 'SENT', 'PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'BROUILLON', 'ENVOYÉ', 'ACCEPTÉ', 'REFUSÉ', 'EXPIRÉ'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Statut invalide' });
    }

    const devis = await Devis.findById(req.params.id);
    if (!devis) {
      return res.status(404).json({ message: 'Devis non trouvé' });
    }

    if (req.userRole === 'CLIENT') {
      const user = await User.findById(req.userId);

      if (!user || !user.clientId) {
        return res.status(403).json({ message: 'Accès refusé. Vous n\'êtes pas associé à un client.' });
      }

      if (devis.clientId.toString() !== user.clientId.toString()) {
        return res.status(403).json({ message: 'Accès refusé. Ce devis ne vous appartient pas.' });
      }

      if (status !== 'ACCEPTED' && status !== 'REJECTED' && status !== 'ACCEPTÉ' && status !== 'REFUSÉ') {
        return res.status(403).json({ message: 'Accès refusé. Vous ne pouvez qu\'accepter ou refuser un devis.' });
      }
    }

    devis.statut = status;
    await devis.save();

    let clientName = 'Client inconnu';
    if (devis.clientId) {
      const client = await Client.findById(devis.clientId);
      if (client) {
        clientName = client.nom;
      }
    }

    if ((status === 'ACCEPTED' || status === 'REJECTED' || status === 'ACCEPTÉ' || status === 'REFUSÉ') && req.userRole === 'CLIENT') {
      if (devis.vendeurId) {
        const vendeur = await User.findById(devis.vendeurId);
        if (vendeur) {
          console.log(`Devis ${status === 'ACCEPTED' || status === 'ACCEPTÉ' ? 'accepté' : 'refusé'} par ${clientName}. Notification envoyée à ${vendeur.email}`);
        }
      }
    }

    res.json(devis);
  } catch (error) {
    console.error('Error updating devis status:', error);
    res.status(500).json({
      message: 'Erreur lors de la mise à jour du statut du devis',
      error: error.message
    });
  }
});

router.put('/:id', verifyToken, async (req, res) => {
  try {
    console.log('Updating devis with ID:', req.params.id);
    console.log('Update data:', req.body);

    const devis = await Devis.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!devis) {
      return res.status(404).json({ message: 'Devis non trouvé' });
    }

    let clientName = 'Client inconnu';
    if (devis.clientId) {
      const client = await Client.findById(devis.clientId);
      if (client) {
        clientName = client.nom;
      }
    }



    res.json(devis);
  } catch (error) {
    console.error('Error updating devis:', error);
    res.status(400).json({
      message: 'Erreur lors de la mise à jour du devis',
      error: error.message
    });
  }
});

router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const devis = await Devis.findByIdAndDelete(req.params.id);
    if (!devis) {
      return res.status(404).json({ message: 'Devis non trouvé' });
    }



    res.status(204).send();
  } catch (error) {
    console.error('Error deleting devis:', error);
    res.status(500).json({
      message: 'Erreur lors de la suppression du devis',
      error: error.message
    });
  }
});

router.patch('/:id/accept', verifyToken, async (req, res) => {
  try {
    console.log('Accepting devis with ID:', req.params.id);
    console.log('User role:', req.userRole);
    console.log('User ID:', req.userId);
    console.log('Request headers:', req.headers);

    if (!req.params.id || !req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      console.error('Invalid devis ID format:', req.params.id);
      return res.status(400).json({ message: 'Format d\'ID de devis invalide' });
    }

    const existingDevis = await Devis.findById(req.params.id);
    if (!existingDevis) {
      console.error('Devis not found with ID:', req.params.id);
      return res.status(404).json({ message: 'Devis non trouvé' });
    }

    console.log('Devis trouvé:', existingDevis);

    if (existingDevis.statut === 'ACCEPTED' || existingDevis.statut === 'ACCEPTÉ') {
      console.log('Devis already accepted:', req.params.id);
      return res.json(existingDevis);
    }

    if (existingDevis.statut === 'REJECTED' || existingDevis.statut === 'REFUSÉ') {
      console.error('Cannot accept a rejected devis:', req.params.id);
      return res.status(400).json({ message: 'Impossible d\'accepter un devis déjà refusé' });
    }

    const devis = await Devis.findByIdAndUpdate(
      req.params.id,
      { statut: 'ACCEPTED' },
      { new: true, runValidators: true }
    );

    console.log('Devis mis à jour:', devis);



    res.json(devis);
  } catch (error) {
    console.error('Error accepting devis:', error);
    console.error('Error stack:', error.stack);

    res.status(500).json({
      message: 'Erreur lors de l\'acceptation du devis',
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

router.patch('/:id/reject', verifyToken, async (req, res) => {
  try {
    console.log('Rejecting devis with ID:', req.params.id);
    console.log('User role:', req.userRole);
    console.log('User ID:', req.userId);
    console.log('Rejection reason:', req.body.reason);
    console.log('Request headers:', req.headers);
    console.log('Request body:', req.body);

    if (!req.params.id || !req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      console.error('Invalid devis ID format:', req.params.id);
      return res.status(400).json({ message: 'Format d\'ID de devis invalide' });
    }

    const existingDevis = await Devis.findById(req.params.id);
    if (!existingDevis) {
      console.error('Devis not found with ID:', req.params.id);
      return res.status(404).json({ message: 'Devis non trouvé' });
    }

    console.log('Devis trouvé:', existingDevis);

    if (existingDevis.statut === 'REJECTED' || existingDevis.statut === 'REFUSÉ') {
      console.log('Devis already rejected:', req.params.id);
      return res.json(existingDevis);
    }

    if (existingDevis.statut === 'ACCEPTED' || existingDevis.statut === 'ACCEPTÉ') {
      console.error('Cannot reject an accepted devis:', req.params.id);
      return res.status(400).json({ message: 'Impossible de refuser un devis déjà accepté' });
    }

    const updateData = {
      statut: 'REJECTED'
    };

    if (req.body.reason && req.body.reason.trim() !== '') {
      const existingNotes = existingDevis.notes || '';

      updateData.notes = existingNotes
        ? `${existingNotes}\n\nMotif de refus: ${req.body.reason}`
        : `Motif de refus: ${req.body.reason}`;
    }

    console.log('Données de mise à jour:', updateData);

    const devis = await Devis.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    console.log('Devis mis à jour:', devis);



    res.json(devis);
  } catch (error) {
    console.error('Error rejecting devis:', error);
    console.error('Error stack:', error.stack);

    res.status(500).json({
      message: 'Erreur lors du refus du devis',
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

router.post('/:id/convert', verifyToken, async (req, res) => {
  try {
    console.log('Converting devis to facture with ID:', req.params.id);


    const devis = await Devis.findById(req.params.id).populate('clientId');
    if (!devis) {
      return res.status(404).json({ message: 'Devis non trouvé' });
    }

    if (devis.statut !== 'ACCEPTED' && devis.statut !== 'ACCEPTÉ') {
      return res.status(400).json({
        message: 'Seuls les devis acceptés peuvent être convertis en factures'
      });
    }

    console.log('Statut du devis avant conversion:', devis.statut);

    const Facture = require('../models/FactureModel');

    const { generateInvoiceNumber } = require('./FactureRoute');
    const factureNumber = await generateInvoiceNumber();

    const facture = new Facture({
      numero: factureNumber,
      clientId: devis.clientId._id,
      dateEmission: new Date(),
      lignes: devis.lignes.map(ligne => ({
        produit: ligne.produit,
        description: ligne.description,
        quantite: ligne.quantite,
        prixUnitaire: ligne.prixUnitaire,
        montantHT: ligne.montantHT,
        montantTTC: ligne.montantTTC
      })),
      notes: devis.notes,
      statut: 'SENT',
      total: devis.total,
      tauxTVA: devis.tauxTVA || 20
    });

    await facture.save();

    devis.statut = 'ACCEPTED';
    await devis.save();

    res.status(201).json({
      message: 'Devis converti en facture avec succès',
      facture,
      devis
    });
  } catch (error) {
    console.error('Error converting devis to facture:', error);
    res.status(500).json({
      message: 'Erreur lors de la conversion du devis en facture',
      error: error.message
    });
  }
});

router.get("/:id/pdf", verifyToken, async (req, res) => {
  try {
    console.log(`Received GET /devis/${req.params.id}/pdf request`);
    const devis = await Devis.findById(req.params.id).populate("clientId");

    if (!devis) return res.status(404).json({ error: "Quote not found" });

    const pdfBuffer = await generateQuotePDF(devis);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="devis-${devis.numéro}.pdf"`);

    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error generating PDF for quote:", error.message);
    res.status(500).json({ error: "Error while generating PDF for quote" });
  }
});

// ==================== GÉNÉRATION PDF (via renderer partagé TTN) ====================
const generateQuotePDF = async (devis) => {
  const lignes = (devis.articles || []).map(a => ({
    code: a.produitId?.code || 'SRV001',
    designation: a.description || a.produitId?.nom || 'Prestation de service',
    quantite: parseFloat(a.quantite) || 1,
    tauxTVA: parseFloat(a.tva) || 12,
    prixUnitaire: parseFloat(a.prixUnitaire) || 0,
  }));

  return renderTTNDocument({
    type: 'devis',
    numero: devis.numéro,
    dateEmission: devis.dateCréation,
    periodeDebut: devis.periodeDebut,
    periodeFin: devis.periodeFin,
    dateLimitePaiement: devis.dateValidite,
    refUnique: devis._id.toString(),
    client: {
      nom: devis.clientId?.nom || devis.clientId?.raisonSociale || 'Client',
      codeClient: devis.clientId?.codeClient || 'N/A',
      matriculeFiscal: devis.clientId?.matriculeFiscal || 'N/A',
      modeConnexion: devis.clientId?.modeConnexion || 'SMTP',
      rangCompte: devis.clientId?.rangCompte || 'NP',
      profil: devis.clientId?.profil || 'Banques',
    },
    lignes,
  });
};

router.post("/:id/email", verifyToken, async (req, res) => {
  try {
    console.log(`Received POST /devis/${req.params.id}/email request`);
    const devis = await Devis.findById(req.params.id).populate("clientId");

    if (!devis) return res.status(404).json({ error: "Quote not found" });

    let { to, subject, message } = req.body;

    let recipient = to;
    if (!recipient) {
      if (devis.clientId && devis.clientId.email) {
        recipient = devis.clientId.email;
      } else {
        return res.status(400).json({ error: "Recipient email is required" });
      }
    }

    let recipients = recipient;
    if (typeof recipient === 'string' && recipient.includes(',')) {
      recipients = recipient.split(',').map(email => email.trim()).filter(email => email);
      console.log("Multiple recipients detected:", recipients);
    }

    const pdfBuffer = await generateQuotePDF(devis);

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    let companyName = 'Mon Entreprise';
    let emailSignature = 'Cordialement,\nL\'équipe de Mon Entreprise';
    let defaultCurrency = 'EUR';
    let primaryColor = '#f57c00';

    try {
      const Parametres = require('../models/ParametresModel');
      const ResponsableTemplate = require('../models/ResponsableTemplateModel');
      const ResponsableEntreprise = require('../models/ResponsableEntrepriseModel');

      const params = await Parametres.findOne();
      let responsableTemplate = null;
      let entrepriseData = null;

      let entrepriseId = null;

      if (devis.responsableId) {
        entrepriseId = devis.responsableId;
        console.log('Email: Using responsableId as entrepriseId:', entrepriseId);
      }
      else if (devis.vendeurId) {
        const User = require('../models/UserModel');
        const vendeur = await User.findById(devis.vendeurId);
        if (vendeur && vendeur.entrepriseId) {
          entrepriseId = vendeur.entrepriseId;
          console.log('Email: Using vendeur entrepriseId:', entrepriseId);
        }
      }

      if (entrepriseId) {
        responsableTemplate = await ResponsableTemplate.findOne({
          entrepriseId: entrepriseId
        });
        console.log('Email: Found responsable template for enterprise:', entrepriseId);

        try {
          entrepriseData = await ResponsableEntreprise.findOne({ responsableId: entrepriseId });
          console.log('Email: Found entreprise data:', entrepriseData ? 'Yes' : 'No');
        } catch (error) {
          console.warn('Email: Error fetching entreprise data:', error.message);
        }
      }

      if (params) {
        companyName = params.companyName || companyName;
        emailSignature = params.emailSignature || emailSignature;
        defaultCurrency = params.defaultCurrency || 'EUR';
      }

      if (entrepriseData) {
        const dynamicCompanyName = entrepriseData.raisonSociale || entrepriseData.nom;
        if (dynamicCompanyName) {
          companyName = dynamicCompanyName;
          emailSignature = `Cordialement,\nL'équipe de ${dynamicCompanyName}`;
        }
      }

      if (responsableTemplate && responsableTemplate.devisTemplate && responsableTemplate.devisTemplate.color) {
        primaryColor = responsableTemplate.devisTemplate.color.replace(/^["'](.+)["']$/, '$1');
        console.log('Email: Using responsable template color:', primaryColor);
      } else if (templateSettings && templateSettings.color) {
        primaryColor = templateSettings.color.replace(/^["'](.+)["']$/, '$1');
        console.log('Email: Using admin template color:', primaryColor);
      }

      console.log('Email template settings:', {
        primaryColor,
        defaultCurrency,
        companyName,
        hasResponsableTemplate: !!responsableTemplate
      });
    } catch (err) {
      console.warn('Could not load parameters or template settings:', err.message);
    }

    const formatCurrency = (amount) => {
      if (!amount && amount !== 0) return '0';

      const parts = amount.toFixed(2).split('.');
      const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      const decimalPart = parts[1];

      return `${integerPart},${decimalPart} DT`;
    };

    const totalHT = devis.totalHT || 0;
    const tauxTVA = devis.tauxTVA || 0;
    const montantTVA = devis.montantTVA || 0;
    const totalTTC = devis.total || 0;

    const mailOptions = {
      from: `"${companyName}" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
      to: recipients,
      subject: subject || `Devis ${devis.numéro}`,
      text: (message || `Veuillez trouver ci-joint le devis ${devis.numéro}.`) + `\n\n${emailSignature}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <h2 style="color: ${primaryColor}; margin: 0;">Devis ${devis.numéro}</h2>
            <div style="text-align: right;">
              <p style="margin: 0;">Date de création: ${new Date(devis.dateCréation).toLocaleDateString()}</p>
            </div>
          </div>

          <p>${message || `Veuillez trouver ci-joint le devis ${devis.numéro}.`}</p>

          <div style="background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
              <span style="font-weight: bold;">Total HT:</span>
              <span>${formatCurrency(totalHT)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
              <span style="font-weight: bold;">TVA (${tauxTVA}%):</span>
              <span>${formatCurrency(montantTVA)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; color: ${primaryColor}; font-weight: bold;">
              <span>Total TTC:</span>
              <span>${formatCurrency(totalTTC)}</span>
            </div>
          </div>

          <div style="margin-top: 30px;">
            <h3 style="color: ${primaryColor}; margin-bottom: 10px;">Conditions</h3>
            <div style="display: flex; margin-bottom: 5px;">
              <span style="font-weight: bold; width: 200px;">Conditions de règlement:</span>
              <span>45 jours fin de mois</span>
            </div>
            <div style="display: flex;">
              <span style="font-weight: bold; width: 200px;">Mode de règlement:</span>
              <span>Virement bancaire</span>
            </div>
          </div>

          <hr style="border: 1px solid #eee; margin: 30px 0;">
          <p style="color: #666;">${emailSignature.replace(/\n/g, '<br>')}</p>
        </div>
      `,
      attachments: [
        {
          filename: `devis-${devis.numéro}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf'
        }
      ]
    };

    await transporter.sendMail(mailOptions);
    console.log("Email sent successfully to:", typeof recipients === 'object' ? recipients.join(', ') : recipients);



    res.status(200).json({
      message: "Email sent successfully",
      to: recipient,
      subject: mailOptions.subject
    });
  } catch (error) {
    console.error("Error sending email for quote:", error.message);
    res.status(500).json({ error: "Error while sending email for quote", details: error.message });
  }
});

router.get("/:id/print", verifyToken, async (req, res) => {
  try {
    console.log(`Received GET /devis/${req.params.id}/print request`);
    const devis = await Devis.findById(req.params.id).populate("clientId");

    if (!devis) return res.status(404).json({ error: "Quote not found" });

    const pdfBuffer = await generateQuotePDF(devis);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="devis-${devis.numéro}.pdf"`);

    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error preparing print data for quote:", error.message);
    res.status(500).json({ error: "Error while preparing print data for quote" });
  }
});

router.get("/:id/debug-entreprise", verifyToken, async (req, res) => {
  try {
    const ResponsableEntreprise = require('../models/ResponsableEntrepriseModel');
    const devis = await Devis.findById(req.params.id);

    if (!devis) return res.status(404).json({ error: "Quote not found" });

    const allEntreprises = await ResponsableEntreprise.find({});
    let entrepriseData = null;
    let entrepriseId = null;

    if (devis.responsableId) {
      entrepriseId = devis.responsableId;
      entrepriseData = await ResponsableEntreprise.findOne({ responsableId: entrepriseId });
    }

    res.json({
      devisId: req.params.id,
      devisResponsableId: devis.responsableId,
      devisVendeurId: devis.vendeurId,
      entrepriseId: entrepriseId,
      totalEntreprises: allEntreprises.length,
      allEntreprises: allEntreprises.map(e => ({
        _id: e._id,
        nom: e.nom,
        responsableId: e.responsableId,
        adresse: e.adresse
      })),
      foundEntrepriseData: entrepriseData ? {
        nom: entrepriseData.nom,
        raisonSociale: entrepriseData.raisonSociale,
        adresse: entrepriseData.adresse,
        telephone: entrepriseData.telephone
      } : null
    });
  } catch (error) {
    console.error("Debug error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;