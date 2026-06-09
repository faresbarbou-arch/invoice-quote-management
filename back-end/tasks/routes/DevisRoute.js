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

    const existingDevis = await Devis.findOne({ numero: numero });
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
      numero: numeroDevis,
      dateCréation: new Date(),
      statut: 'WAITING_APPROVAL',
      estDemandeClient: true,
      clientId: req.body.clientId || req.userId, // Utiliser l'ID du client ou l'ID de l'utilisateur
      total: 0 // Le total sera calculé par le vendeur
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
      const vendeurs = await User.find({
        role: 'VENDEUR',
        responsables: { $in: [req.userId] }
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
        req.body.responsableId = vendeurUser.responsables[0]; // Prendre le premier responsable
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

    if (!req.body.numero) {
      req.body.numero = await generateDevisNumber();
      console.log(`Numéro de devis généré: ${req.body.numero}`);
    } else {
      const existingDevis = await Devis.findOne({ numero: req.body.numero });
      if (existingDevis) {
        req.body.numero = await generateDevisNumber();
        console.log(`Numéro de devis existant, généré un nouveau: ${req.body.numero}`);
      }
    }

    const devis = new Devis({
      ...req.body,
      dateCréation: req.body.dateCréation || new Date(),
      vendeurId: req.userId // Set the vendeurId to the current user's ID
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
        responsables: { $in: [user._id] }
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

      const vendeurs = await User.find({
        role: 'VENDEUR',
        responsables: { $in: [req.userId] }
      });

      const vendeurIds = vendeurs.map(v => v._id);
      console.log('Found vendeurs for responsable:', vendeurIds);

      let orConditions = [
        { vendeurId: new mongoose.Types.ObjectId(req.userId) }, // Quotes created by responsable
        { responsableId: new mongoose.Types.ObjectId(req.userId) } // Quotes assigned to responsable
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
      return res.json(existingDevis); // Retourner le devis tel quel s'il est déjà accepté
    }

    if (existingDevis.statut === 'REJECTED' || existingDevis.statut === 'REFUSÉ') {
      console.error('Cannot accept a rejected devis:', req.params.id);
      return res.status(400).json({ message: 'Impossible d\'accepter un devis déjà refusé' });
    }

    const devis = await Devis.findByIdAndUpdate(
      req.params.id,
      { statut: 'ACCEPTED' }, // Utiliser ACCEPTED au lieu de ACCEPTÉ pour compatibilité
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
      return res.json(existingDevis); // Retourner le devis tel quel s'il est déjà refusé
    }

    if (existingDevis.statut === 'ACCEPTED' || existingDevis.statut === 'ACCEPTÉ') {
      console.error('Cannot reject an accepted devis:', req.params.id);
      return res.status(400).json({ message: 'Impossible de refuser un devis déjà accepté' });
    }

    const updateData = {
      statut: 'REJECTED' // Utiliser REJECTED au lieu de REFUSÉ pour compatibilité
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
    res.setHeader('Content-Disposition', `attachment; filename="devis-${devis.numero}.pdf"`);

    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error generating PDF for quote:", error.message);
    res.status(500).json({ error: "Error while generating PDF for quote" });
  }
});

const generateQuotePDF = async (devis) => {
  return new Promise(async (resolve, reject) => {
    try {
      const ResponsableTemplate = require('../models/ResponsableTemplateModel');
      const BaseTemplate = require('../models/BaseTemplateModel');
      const Parametres = require('../models/ParametresModel');
      const ResponsableEntreprise = require('../models/ResponsableEntrepriseModel');

      let responsableTemplate = null;
      let baseTemplate = null;
      let params = await Parametres.findOne();
      let entrepriseData = null;

      let entrepriseId = null;

      if (devis.responsableId) {
        entrepriseId = devis.responsableId;
        console.log('Using responsableId as entrepriseId:', entrepriseId);
      }
      else if (devis.vendeurId) {
        const User = require('../models/UserModel');
        const vendeur = await User.findById(devis.vendeurId);
        if (vendeur && vendeur.entrepriseId) {
          entrepriseId = vendeur.entrepriseId;
          console.log('Using vendeur entrepriseId:', entrepriseId);
        }
      }
      else if (devis.clientId && devis.clientId.entrepriseId) {
        entrepriseId = devis.clientId.entrepriseId;
        console.log('Using client entrepriseId (fallback):', entrepriseId);
      }

      if (entrepriseId) {
        responsableTemplate = await ResponsableTemplate.findOne({
          entrepriseId: entrepriseId
        }).populate('devisTemplate.baseTemplateId');

        if (responsableTemplate && responsableTemplate.devisTemplate.baseTemplateId) {
          baseTemplate = responsableTemplate.devisTemplate.baseTemplateId;
          console.log('Found responsable template for enterprise:', entrepriseId);
        }

        try {
          entrepriseData = await ResponsableEntreprise.findOne({ responsableId: entrepriseId });
          console.log('Found entreprise data:', entrepriseData ? 'Yes' : 'No');
        } catch (error) {
          console.warn('Error fetching entreprise data:', error.message);
        }
      } else {
        console.log('No enterprise ID found for template lookup');
      }

      let primaryColor = '#f57c00'; // Default BenYounes Web orange color
      let logoPath = null;

      if (responsableTemplate && responsableTemplate.devisTemplate) {
        primaryColor = responsableTemplate.devisTemplate.color || primaryColor;
        logoPath = responsableTemplate.devisTemplate.logo;
      }

      if (!logoPath && params) {
        logoPath = params.logo;
      }

      if (primaryColor && typeof primaryColor === 'string') {
        primaryColor = primaryColor.replace(/^["'](.+)["']$/, '$1');
      }

      const isValidHex = /^#?([a-f\d]{3}|[a-f\d]{6})$/i.test(primaryColor);
      if (!isValidHex) {
        console.warn(`Invalid hex color: ${primaryColor}, falling back to default #f57c00`);
        primaryColor = '#f57c00'; // Fallback to BenYounes Web orange color
      }

      if (!primaryColor.startsWith('#')) {
        primaryColor = '#' + primaryColor;
      }

      if (primaryColor.length === 4) {
        primaryColor = '#' + primaryColor[1] + primaryColor[1] + primaryColor[2] + primaryColor[2] + primaryColor[3] + primaryColor[3];
      }

      console.log('Using primary color for quote (validated):', primaryColor);

      let templateLayout = 'standard'; // Default layout
      if (baseTemplate && baseTemplate.layout) {
        templateLayout = baseTemplate.layout;
      }
      console.log('Using template layout for quote:', templateLayout);

      const defaultCurrency = params?.defaultCurrency || 'EUR';

      console.log('Using template settings for quote:', {
        type: 'devis',
        color: primaryColor,
        currency: defaultCurrency,
        logo: logoPath || 'No logo',
        layout: templateLayout || 'standard'
      });

      const formatCurrency = (amount) => {
        if (!amount && amount !== 0) return '0';

        const parts = amount.toFixed(2).split('.');
        const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        const decimalPart = parts[1];

        return `${integerPart},${decimalPart} DT`;
      };

      const doc = new PDFDocument({
        margin: 30, // Reduced margins to fit more content
        autoFirstPage: true,
        size: 'A4',
        layout: 'portrait',
        compress: true, // Enable compression
        bufferPages: true // Enable buffer pages to prevent automatic page breaks
      });

      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });

      let totalHT = 0;
      if (devis.lignes && devis.lignes.length > 0) {
        devis.lignes.forEach(ligne => {
          const montantHT = (ligne.montantHT || ligne.prixUnitaire * ligne.quantite);
          totalHT += montantHT;
        });
      }

      const tauxTVA = devis.tauxTVA || 0;
      const montantTVA = totalHT * (tauxTVA / 100);
      const totalTTC = totalHT + montantTVA;

      doc.rect(0, 0, doc.page.width, doc.page.height).fill('#FFFFFF');

      console.log('Using orange text for header instead of background color');

      if (templateLayout === 'moderne') {
        console.log('Applying MODERNE layout for quote');

        try {
          console.log('Logo path from database:', logoPath);

          if (logoPath) {
            const cleanLogoPath = logoPath.replace(/^["'](.+)["']$/, '$1');
            console.log('Cleaned logo path:', cleanLogoPath);

            const possiblePaths = [];

            if (cleanLogoPath.startsWith('/uploads/')) {
              possiblePaths.push(path.join(__dirname, '..', cleanLogoPath));
            }

            if (cleanLogoPath.startsWith('uploads/')) {
              possiblePaths.push(path.join(__dirname, '..', cleanLogoPath));
            }

            const filename = path.basename(cleanLogoPath);
            possiblePaths.push(path.join(__dirname, '..', 'uploads', filename));

            if (filename.includes('-')) {
              const parts = filename.split('-');
              if (parts.length >= 2) {
                const uniqueId = parts[parts.length - 1];
                try {
                  const uploadFiles = fs.readdirSync(path.join(__dirname, '..', 'uploads'));
                  const matchingFile = uploadFiles.find(file => file.includes(uniqueId));
                  if (matchingFile) {
                    console.log('Found matching file by unique ID:', matchingFile);
                    possiblePaths.push(path.join(__dirname, '..', 'uploads', matchingFile));
                  }
                } catch (err) {
                  console.warn('Error listing upload directory:', err.message);
                }
              }
            }

            possiblePaths.push(path.join(__dirname, '..', 'uploads', 'logos', filename));

            if (cleanLogoPath.includes('/uploads/')) {
              possiblePaths.push(path.join(__dirname, '..', cleanLogoPath.replace('/uploads/', '')));
            }

            possiblePaths.push(cleanLogoPath);

            possiblePaths.push(path.join(__dirname, '..', 'uploads', cleanLogoPath));

            console.log('Trying these paths for logo:', possiblePaths);

            let logoAdded = false;
            for (const tryPath of possiblePaths) {
              console.log('Checking if logo exists at:', tryPath);
              if (fs.existsSync(tryPath)) {
                console.log('Logo found at:', tryPath);
                doc.image(tryPath, 50, 15, { width: 70, height: 70 });
                console.log('Logo added to PDF successfully on LEFT side (moderne layout)');
                logoAdded = true;
                break;
              }
            }

            if (!logoAdded) {
              console.warn('Logo file not found at any path. Tried:', possiblePaths.join(', '));
            }
          } else {
            console.log('No logo specified for this template');
          }
        } catch (logoError) {
          console.warn('Could not add logo to PDF:', logoError.message);
          console.error('Logo error stack:', logoError.stack);
        }

        doc.fillColor(primaryColor)
           .fontSize(24)  // Larger font for moderne style
           .font('Helvetica-Bold')
           .text(`Devis`, 400, 30, { align: 'right' });

        doc.fillColor('#000000')
           .fontSize(14)
           .font('Helvetica')
           .text(`${devis.numero}`, 400, 55, { align: 'right' });

        doc.fontSize(12)
           .text(`Date d'émission: ${new Date(devis.dateCréation).toLocaleDateString()}`, 400, 75, { align: 'right' });

      } else {
        console.log('Applying STANDARD layout for quote');

        try {
          console.log('Logo path from database:', logoPath);

          if (logoPath) {
            const cleanLogoPath = logoPath.replace(/^["'](.+)["']$/, '$1');
            console.log('Cleaned logo path:', cleanLogoPath);

            const possiblePaths = [];

            if (cleanLogoPath.startsWith('/uploads/')) {
              possiblePaths.push(path.join(__dirname, '..', cleanLogoPath));
            }

            if (cleanLogoPath.startsWith('uploads/')) {
              possiblePaths.push(path.join(__dirname, '..', cleanLogoPath));
            }

            const filename = path.basename(cleanLogoPath);
            possiblePaths.push(path.join(__dirname, '..', 'uploads', filename));

            if (filename.includes('-')) {
              const parts = filename.split('-');
              if (parts.length >= 2) {
                const uniqueId = parts[parts.length - 1];
                try {
                  const uploadFiles = fs.readdirSync(path.join(__dirname, '..', 'uploads'));
                  const matchingFile = uploadFiles.find(file => file.includes(uniqueId));
                  if (matchingFile) {
                    console.log('Found matching file by unique ID:', matchingFile);
                    possiblePaths.push(path.join(__dirname, '..', 'uploads', matchingFile));
                  }
                } catch (err) {
                  console.warn('Error listing upload directory:', err.message);
                }
              }
            }

            possiblePaths.push(path.join(__dirname, '..', 'uploads', 'logos', filename));

            if (cleanLogoPath.includes('/uploads/')) {
              possiblePaths.push(path.join(__dirname, '..', cleanLogoPath.replace('/uploads/', '')));
            }

            possiblePaths.push(cleanLogoPath);

            possiblePaths.push(path.join(__dirname, '..', 'uploads', cleanLogoPath));

            console.log('Trying these paths for logo:', possiblePaths);

            let logoAdded = false;
            for (const tryPath of possiblePaths) {
              console.log('Checking if logo exists at:', tryPath);
              if (fs.existsSync(tryPath)) {
                console.log('Logo found at:', tryPath);
                doc.image(tryPath, 480, 15, { width: 70, height: 70 });
                console.log('Logo added to PDF successfully on RIGHT side (standard layout)');
                logoAdded = true;
                break;
              }
            }

            if (!logoAdded) {
              console.warn('Logo file not found at any path. Tried:', possiblePaths.join(', '));
            }
          } else {
            console.log('No logo specified for this template');
          }
        } catch (logoError) {
          console.warn('Could not add logo to PDF:', logoError.message);
          console.error('Logo error stack:', logoError.stack);
        }

        doc.fillColor(primaryColor)
           .fontSize(18)
           .font('Helvetica-Bold')
           .text(`Devis ${devis.numéro}`, 50, 50);

        doc.fontSize(12)
           .font('Helvetica')
           .text(`Date d'émission: ${new Date(devis.dateCréation).toLocaleDateString()}`, 50, 75);
      }

      doc.fillColor('#000000');

      const leftColumnX = 40;
      const rightColumnX = 300;
      const sectionY = 100;
      const lineHeight = 15; // Reduced line height to fit more content

      doc.fillColor(primaryColor)
         .fontSize(14)
         .font('Helvetica-Bold')
         .text('Émetteur', leftColumnX, sectionY);

      const companyName = entrepriseData?.raisonSociale || entrepriseData?.nom || 'Mon Entreprise';
      const contactName = entrepriseData?.nom || 'Contact';
      const companyAddress = entrepriseData?.adresse || 'Adresse non renseignée';

      doc.fillColor('#000000')
         .fontSize(12)
         .font('Helvetica-Bold')
         .text('Société :', leftColumnX, sectionY + lineHeight);

      doc.font('Helvetica')
         .text(companyName, leftColumnX + 100, sectionY + lineHeight);

      doc.font('Helvetica-Bold')
         .text('Votre contact :', leftColumnX, sectionY + lineHeight*2);

      doc.font('Helvetica')
         .text(contactName, leftColumnX + 100, sectionY + lineHeight*2);

      doc.font('Helvetica-Bold')
         .text('Adresse :', leftColumnX, sectionY + lineHeight*3);

      doc.font('Helvetica')
         .text(companyAddress, leftColumnX + 100, sectionY + lineHeight*3);

      doc.fillColor(primaryColor)
         .fontSize(14)
         .font('Helvetica-Bold')
         .text('Destinataire', rightColumnX, sectionY);

      if (devis.clientId) {
        doc.fillColor('#000000')
           .fontSize(12)
           .font('Helvetica-Bold')
           .text('Nom :', rightColumnX, sectionY + lineHeight);

        doc.font('Helvetica')
           .text(devis.clientId.nom || 'N/A', rightColumnX + 70, sectionY + lineHeight);

        doc.font('Helvetica-Bold')
           .text('Adresse :', rightColumnX, sectionY + lineHeight*2);

        doc.font('Helvetica')
           .text(devis.clientId.adresse || 'N/A', rightColumnX + 70, sectionY + lineHeight*2);

        doc.font('Helvetica-Bold')
           .text('Email :', rightColumnX, sectionY + lineHeight*3);

        doc.font('Helvetica')
           .text(devis.clientId.email || 'N/A', rightColumnX + 70, sectionY + lineHeight*3);
      }

      const tableTop = 260;

      doc.fillColor(primaryColor)
         .fontSize(14)
         .font('Helvetica-Bold')
         .text('Détail', 50, tableTop - 30);

      if (templateLayout === 'moderne') {
        console.log('Applying MODERNE table style for quote');

        const colType = { x: 60, width: 80 };
        const colDesc = { x: 140, width: 160 };
        const colPrice = { x: 300, width: 80 };
        const colQty = { x: 380, width: 50 };
        const colTVA = { x: 430, width: 40 };
        const colTotal = { x: 470, width: 70 };

        doc.fillColor('#e0e0e0').rect(52, tableTop + 2, 500, 25).fill();

        doc.fillColor('#f8f9fa').rect(50, tableTop, 500, 25).fill();

        doc.strokeColor('#d1d5db').lineWidth(1.5);
        doc.rect(50, tableTop, 500, 25).stroke();

        doc.strokeColor('#e5e7eb').lineWidth(1);
        doc.moveTo(colDesc.x - 10, tableTop).lineTo(colDesc.x - 10, tableTop + 25).stroke();
        doc.moveTo(colPrice.x - 10, tableTop).lineTo(colPrice.x - 10, tableTop + 25).stroke();
        doc.moveTo(colQty.x - 10, tableTop).lineTo(colQty.x - 10, tableTop + 25).stroke();
        doc.moveTo(colTVA.x - 10, tableTop).lineTo(colTVA.x - 10, tableTop + 25).stroke();
        doc.moveTo(colTotal.x - 10, tableTop).lineTo(colTotal.x - 10, tableTop + 25).stroke();

        doc.strokeColor(primaryColor).lineWidth(2);
        doc.moveTo(50, tableTop + 25).lineTo(550, tableTop + 25).stroke();

        doc.fillColor('#374151').fontSize(10).font('Helvetica-Bold');
        doc.text('TYPE', colType.x, tableTop + 10, { width: colType.width, align: 'left' });
        doc.text('DESCRIPTION', colDesc.x, tableTop + 10, { width: colDesc.width, align: 'left' });
        doc.text('PRIX UNIT.', colPrice.x, tableTop + 10, { width: colPrice.width, align: 'right' });
        doc.text('QTÉ', colQty.x, tableTop + 10, { width: colQty.width, align: 'center' });
        doc.text('TVA', colTVA.x, tableTop + 10, { width: colTVA.width, align: 'center' });
        doc.text('TOTAL HT', colTotal.x, tableTop + 10, { width: colTotal.width, align: 'right' });

      } else {
        console.log('Applying STANDARD table style for quote');

        doc.rect(50, tableTop, 500, 25).fill(primaryColor);

        const colType = { x: 60, width: 80 };
        const colDesc = { x: 140, width: 160 };
        const colPrice = { x: 300, width: 80 };
        const colQty = { x: 380, width: 50 };
        const colTVA = { x: 430, width: 40 };
        const colTotal = { x: 470, width: 70 };

        doc.fillColor('#FFFFFF').fontSize(12);
        doc.text('Type', colType.x, tableTop + 7, { width: colType.width, align: 'left' });
        doc.text('Description', colDesc.x, tableTop + 7, { width: colDesc.width, align: 'left' });
        doc.text('Prix unitaire', colPrice.x, tableTop + 7, { width: colPrice.width, align: 'right' });
        doc.text('Quantité', colQty.x, tableTop + 7, { width: colQty.width, align: 'center' });
        doc.text('TVA', colTVA.x, tableTop + 7, { width: colTVA.width, align: 'center' });
        doc.text('Total HT', colTotal.x, tableTop + 7, { width: colTotal.width, align: 'right' });
      }

      const colType = { x: 60, width: 80 };
      const colDesc = { x: 140, width: 160 };
      const colPrice = { x: 300, width: 80 };
      const colQty = { x: 380, width: 50 };
      const colTVA = { x: 430, width: 40 };
      const colTotal = { x: 470, width: 70 };

      doc.fillColor('#000000');

      let y = tableTop + 25;
      const rowHeight = templateLayout === 'moderne' ? 22 : 20; // Slightly taller rows for moderne

      if (devis.lignes && devis.lignes.length > 0) {
        devis.lignes.forEach((ligne, i) => {
          if (templateLayout === 'moderne') {
            if (i % 2 === 0) {
              doc.fillColor('#fafbfc').rect(50, y - 2, 500, rowHeight).fill();
            } else {
              doc.fillColor('#ffffff').rect(50, y - 2, 500, rowHeight).fill();
            }

            doc.strokeColor('#f1f3f4').lineWidth(0.5);
            doc.rect(50, y - 2, 500, rowHeight).stroke();

            doc.strokeColor('#e8eaed').lineWidth(0.5);
            doc.moveTo(colDesc.x - 10, y - 2).lineTo(colDesc.x - 10, y - 2 + rowHeight).stroke();
            doc.moveTo(colPrice.x - 10, y - 2).lineTo(colPrice.x - 10, y - 2 + rowHeight).stroke();
            doc.moveTo(colQty.x - 10, y - 2).lineTo(colQty.x - 10, y - 2 + rowHeight).stroke();
            doc.moveTo(colTVA.x - 10, y - 2).lineTo(colTVA.x - 10, y - 2 + rowHeight).stroke();
            doc.moveTo(colTotal.x - 10, y - 2).lineTo(colTotal.x - 10, y - 2 + rowHeight).stroke();
          } else {
            if (i % 2 === 0) {
              doc.rect(50, y - 5, 500, rowHeight).fill('#f5f5f5');
              doc.fillColor('#000000');
            }
          }

          const montantHT = (ligne.montantHT || ligne.prixUnitaire * ligne.quantite);

          const type = ligne.type || 'Service';

          if (templateLayout === 'moderne') {
            doc.fillColor('#374151').fontSize(9).font('Helvetica');

            const textY = y + 7; // Center text vertically in the row
            doc.text(type, colType.x, textY, { width: colType.width, align: 'left' });
            doc.text(ligne.description || 'N/A', colDesc.x, textY, { width: colDesc.width, align: 'left' });

            doc.fillColor('#1f2937');
            doc.text(formatCurrency(ligne.prixUnitaire || 0), colPrice.x, textY, { width: colPrice.width, align: 'right' });
            doc.text(ligne.quantite?.toString() || '0', colQty.x, textY, { width: colQty.width, align: 'center' });
            doc.text(`${tauxTVA}%`, colTVA.x, textY, { width: colTVA.width, align: 'center' });

            doc.fillColor(primaryColor).font('Helvetica-Bold');
            doc.text(formatCurrency(montantHT), colTotal.x, textY, { width: colTotal.width, align: 'right' });
          } else {
            doc.text(type, colType.x, y, { width: colType.width, align: 'left' });
            doc.text(ligne.description || 'N/A', colDesc.x, y, { width: colDesc.width, align: 'left' });
            doc.text(formatCurrency(ligne.prixUnitaire || 0), colPrice.x, y, { width: colPrice.width, align: 'right' });
            doc.text(ligne.quantite?.toString() || '0', colQty.x, y, { width: colQty.width, align: 'center' });
            doc.text(`${tauxTVA}%`, colTVA.x, y, { width: colTVA.width, align: 'center' });
            doc.text(formatCurrency(montantHT), colTotal.x, y, { width: colTotal.width, align: 'right' });
          }

          y += rowHeight;
        });
      } else {
        doc.text('Aucune ligne de devis', 60, y);
        y += rowHeight;
      }

      y += 10;
      doc.moveTo(50, y).lineTo(550, y).stroke();
      y += 20;

      doc.rect(50, y, 500, 60).fill('#f9f9f9');  // Reduced height from 70 to 60
      doc.fillColor('#000000');

      const valueX = 500;
      const labelWidth = 100;  // Width for the label

      doc.fontSize(9);  // Reduced font size
      doc.font('Helvetica');  // Regular font
      doc.text('Total HT:', valueX - labelWidth - 10, y + 10, { width: labelWidth, align: 'right' });  // Right-aligned label
      doc.text(formatCurrency(totalHT), valueX - 10, y + 10, { align: 'right' });  // Right-aligned value

      doc.font('Helvetica');  // Regular font
      doc.text(`TVA (${tauxTVA}%):`, valueX - labelWidth - 10, y + 25, { width: labelWidth, align: 'right' });  // Right-aligned label
      doc.text(formatCurrency(montantTVA), valueX - 10, y + 25, { align: 'right' });  // Right-aligned value

      doc.fontSize(10);  // Slightly larger than other totals but still smaller than before
      doc.font('Helvetica-Bold');
      doc.fillColor(primaryColor);
      doc.text('Total TTC:', valueX - labelWidth - 10, y + 45, { width: labelWidth, align: 'right' });  // Right-aligned label
      doc.text(formatCurrency(totalTTC), valueX - 10, y + 45, { align: 'right' });  // Right-aligned value

      doc.fillColor('#000000');
      doc.font('Helvetica');

      y += 80;

      doc.fillColor(primaryColor)
         .fontSize(14)
         .font('Helvetica-Bold')
         .text('Conditions', 50, y);

      const conditionsY = y + 20;
      doc.rect(50, conditionsY, 500, 50).fill('#f9f9f9');

      doc.fillColor('#000000');

      doc.fontSize(10)
         .font('Helvetica-Bold')
         .text('Conditions de règlement :', 65, conditionsY + 10);

      doc.font('Helvetica')
         .text('45 jours fin de mois', 250, conditionsY + 10);

      doc.font('Helvetica-Bold')
         .text('Mode de règlement :', 65, conditionsY + 30);

      doc.font('Helvetica')
         .text('Virement bancaire', 250, conditionsY + 30);

      y = conditionsY + 60;

      if (devis.notes) {
        doc.text('Notes:', 50, y, { underline: true });
        doc.text(devis.notes, 50, y + 20);
        y += 60; // Add space after notes
      }

      if (devis.statut) {
        console.log('Adding status indicator below Conditions section for status:', devis.statut);

        let validColor = primaryColor;
        let statusText = '';

        switch(devis.statut) {
          case 'ACCEPTED':
          case 'ACCEPTÉ':
            statusText = 'ACCEPTÉ';
            validColor = '#4caf50'; // Green/success color
            break;
          case 'SENT':
          case 'ENVOYÉ':
            statusText = 'ENVOYÉ';
            validColor = '#ff9800'; // Orange/warning color
            break;
          case 'DRAFT':
          case 'BROUILLON':
            statusText = 'BROUILLON';
            validColor = '#2196f3'; // Blue/info color
            break;
          case 'REJECTED':
          case 'REFUSÉ':
            statusText = 'REFUSÉ';
            validColor = '#f44336'; // Red/error color
            break;
          case 'EXPIRED':
          case 'EXPIRÉ':
            statusText = 'EXPIRÉ';
            validColor = '#9e9e9e'; // Grey color
            break;
          case 'PENDING':
          case 'EN ATTENTE':
            statusText = 'EN ATTENTE';
            validColor = '#ff9800'; // Orange/warning color
            break;
          default:
            statusText = devis.statut;
            validColor = primaryColor;
        }

        const isValidHex = /^#?([a-f\d]{3}|[a-f\d]{6})$/i.test(validColor);
        if (!isValidHex) {
          console.warn(`Invalid hex color for status: ${validColor}, falling back to default #f57c00`);
          validColor = '#f57c00'; // Fallback to BenYounes Web orange color
        }

        if (!validColor.startsWith('#')) {
          validColor = '#' + validColor;
        }

        if (validColor.length === 4) {
          validColor = '#' + validColor[1] + validColor[1] + validColor[2] + validColor[2] + validColor[3] + validColor[3];
        }

        console.log(`Using validated color for ${statusText} status:`, validColor);

        doc.rect(50, y, 60, 20).fill(validColor);  // Reduced size for consistency with invoices
        doc.fillColor('#FFFFFF');
        doc.fontSize(9);  // Smaller font size for consistency with invoices
        doc.text(statusText, 50, y + 5, { width: 60, align: 'center' });  // Adjusted position and translated to French
        doc.fillColor('#000000');

        console.log(`Added ${statusText} status with color:`, validColor);

        y += 30;  // Reduced for consistency with invoices

        console.log('Added status with color:', validColor);
      }

      y += 20; // Add some space before the footer
      doc.fontSize(8) // Smaller font size
         .text(`Devis ${devis.numero}`, 50, y);

      console.log('Ensuring content fits on a single page');

      doc.end();
    } catch (error) {
      console.error('Error generating PDF:', error);
      reject(error);
    }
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
    let primaryColor = '#f57c00'; // BenYounes Web orange color

    try {
      const Parametres = require('../models/ParametresModel');
      const ResponsableTemplate = require('../models/ResponsableTemplateModel');

      const params = await Parametres.findOne();
      let responsableTemplate = null;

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
      }

      if (params) {
        companyName = params.companyName || companyName;
        emailSignature = params.emailSignature || emailSignature;
        defaultCurrency = params.defaultCurrency || 'EUR';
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
      subject: subject || `Devis ${devis.numero}`,
      text: (message || `Veuillez trouver ci-joint le devis ${devis.numero}.`) + `\n\n${emailSignature}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <h2 style="color: ${primaryColor}; margin: 0;">Devis ${devis.numero}</h2>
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
          filename: `devis-${devis.numero}.pdf`,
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
    res.setHeader('Content-Disposition', `inline; filename="devis-${devis.numero}.pdf"`);

    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error preparing print data for quote:", error.message);
    res.status(500).json({ error: "Error while preparing print data for quote" });
  }
});

module.exports = router;