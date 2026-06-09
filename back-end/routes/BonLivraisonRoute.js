const express = require('express');
const router = express.Router();
const BonLivraison = require('../models/BonLivraisonModel');
const Livreur = require('../models/LivreurModel');
const Client = require('../models/ClientModel');
const User = require('../models/UserModel');
const { verifyToken, isResponsable, isVendeur } = require('../middleware/authMiddleware');
const nodemailer = require('nodemailer');
const PDFDocument = require('pdfkit');
const dotenv = require('dotenv');

dotenv.config();

const canAccessBonLivraison = [verifyToken, (req, res, next) => {
    if (req.userRole === 'RESPONSABLE' || req.userRole === 'VENDEUR' || req.userRole === 'ADMIN') {
        next();
    } else {
        return res.status(403).json({ message: 'Accès non autorisé' });
    }
}];
router.get("/bon-livraisons/:id/pdf", verifyToken, async (req, res) => {
  try {
    console.log(`Received GET /bon-livraisons/${req.params.id}/pdf request`);
    const bonLivraison = await BonLivraison.findById(req.params.id)
      .populate("clientId", "nom email telephone adresse ville codePostal")
      .populate("livreurId", "nom prenom telephone vehicule")
      .populate("vendeurId", "nom prenom email")
      .populate("responsableId", "nom prenom email")
      .populate("factureId", "numero")
      .populate("devisId", "numéro");

    if (!bonLivraison) return res.status(404).json({ error: "Bon de livraison not found" });

    if (req.userRole === 'RESPONSABLE' && bonLivraison.responsableId._id.toString() !== req.userId) {
      return res.status(403).json({ error: "Access denied to this bon de livraison" });
    }
    if (req.userRole === 'VENDEUR' && bonLivraison.vendeurId && bonLivraison.vendeurId._id.toString() !== req.userId) {
      const vendeur = await User.findById(req.userId).populate('responsables');
      const responsableIds = vendeur.responsables.map(r => r._id.toString());
      if (!responsableIds.includes(bonLivraison.responsableId._id.toString())) {
        return res.status(403).json({ error: "Access denied to this bon de livraison" });
      }
    }
    const pdfBuffer = await generateBonLivraisonPDF(bonLivraison);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="bon-livraison-${bonLivraison.numero}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error generating PDF for bon de livraison:", error.message);
    res.status(500).json({ error: "Error while generating PDF for bon de livraison" });
  }
});

router.get("/bon-livraisons/:id/print", verifyToken, async (req, res) => {
  try {
    console.log(`Received GET /bon-livraisons/${req.params.id}/print request`);
    const bonLivraison = await BonLivraison.findById(req.params.id)
      .populate("clientId", "nom email telephone adresse ville codePostal")
      .populate("livreurId", "nom prenom telephone vehicule")
      .populate("vendeurId", "nom prenom email")
      .populate("responsableId", "nom prenom email")
      .populate("factureId", "numero")
      .populate("devisId", "numéro");

    if (!bonLivraison) return res.status(404).json({ error: "Bon de livraison not found" });

    console.log("Bon de livraison data for PDF:", {
      numero: bonLivraison.numero,
      client: bonLivraison.clientId?.nom,
      livreur: bonLivraison.livreurId?.nom,
      lignes: bonLivraison.lignes?.length,
      fullData: JSON.stringify(bonLivraison, null, 2)
    });

    if (req.userRole === 'RESPONSABLE' && bonLivraison.responsableId._id.toString() !== req.userId) {
      return res.status(403).json({ error: "Access denied to this bon de livraison" });
    }
    if (req.userRole === 'VENDEUR' && bonLivraison.vendeurId && bonLivraison.vendeurId._id.toString() !== req.userId) {
      const vendeur = await User.findById(req.userId).populate('responsables');
      const responsableIds = vendeur.responsables.map(r => r._id.toString());
      if (!responsableIds.includes(bonLivraison.responsableId._id.toString())) {
        return res.status(403).json({ error: "Access denied to this bon de livraison" });
      }
    }

    const pdfBuffer = await generateBonLivraisonPDF(bonLivraison);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="bon-livraison-${bonLivraison.numero}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error preparing PDF for printing bon de livraison:", error.message);
    res.status(500).json({ error: "Error while preparing PDF for printing bon de livraison" });
  }
});

router.post("/bon-livraisons/:id/email", verifyToken, async (req, res) => {
  try {
    console.log(`Received POST /bon-livraisons/${req.params.id}/email request`);
    const bonLivraison = await BonLivraison.findById(req.params.id)
      .populate("clientId")
      .populate("livreurId")
      .populate("vendeurId")
      .populate("responsableId");

    if (!bonLivraison) return res.status(404).json({ error: "Bon de livraison not found" });

    if (req.userRole === 'RESPONSABLE' && bonLivraison.responsableId._id.toString() !== req.userId) {
      return res.status(403).json({ error: "Access denied to this bon de livraison" });
    }
    if (req.userRole === 'VENDEUR' && bonLivraison.vendeurId && bonLivraison.vendeurId._id.toString() !== req.userId) {
      const vendeur = await User.findById(req.userId).populate('responsables');
      const responsableIds = vendeur.responsables.map(r => r._id.toString());
      if (!responsableIds.includes(bonLivraison.responsableId._id.toString())) {
        return res.status(403).json({ error: "Access denied to this bon de livraison" });
      }
    }

    let { to, subject, message } = req.body;

    if (!to) {
      if (bonLivraison.clientId && bonLivraison.clientId.email) {
        to = bonLivraison.clientId.email;
      } else {
        return res.status(400).json({ error: "Recipient email is required" });
      }
    }

    let recipients = to;
    if (typeof to === 'string' && to.includes(',')) {
      recipients = to.split(',').map(email => email.trim()).filter(email => email);
      console.log("Multiple recipients detected:", recipients);
    }

    const pdfBuffer = await generateBonLivraisonPDF(bonLivraison);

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

    let companyName = "Votre Entreprise";
    let primaryColor = "#1976d2";
    let emailSignature = "Cordialement,\nL'équipe de livraison";

    try {
      const Parametres = require('../models/ParametresModel');
      const ResponsableTemplate = require('../models/ResponsableTemplateModel');

      const params = await Parametres.findOne();
      let responsableTemplate = null;

      let entrepriseId = null;

      if (bonLivraison.responsableId) {
        entrepriseId = bonLivraison.responsableId;
        console.log('Email: Using responsableId as entrepriseId:', entrepriseId);
      }

      if (entrepriseId) {
        responsableTemplate = await ResponsableTemplate.findOne({ responsableId: entrepriseId });
        console.log('Email: Found responsable template:', responsableTemplate);
      }

      if (params) {
        companyName = params.nomEntreprise || companyName;
        emailSignature = `Cordialement,\n${companyName}`;
      }

      if (responsableTemplate) {
        primaryColor = responsableTemplate.couleurPrimaire || primaryColor;
      }
    } catch (error) {
      console.error('Error getting company information for email:', error);
    }

    const mailOptions = {
      from: `"${companyName}" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
      to: recipients,
      subject: subject || `Bon de Livraison ${bonLivraison.numero}`,
      text: (message || `Veuillez trouver ci-joint le bon de livraison ${bonLivraison.numero}.`) + `\n\n${emailSignature}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <h2 style="color: ${primaryColor}; margin: 0;">Bon de Livraison ${bonLivraison.numero}</h2>
            <div style="text-align: right;">
              <p style="margin: 0;">Date de livraison: ${bonLivraison.dateLivraison ? new Date(bonLivraison.dateLivraison).toLocaleDateString() : 'À définir'}</p>
            </div>
          </div>

          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
            <h3 style="margin-top: 0; color: ${primaryColor};">Informations de livraison</h3>
            <p><strong>Client:</strong> ${bonLivraison.clientId?.nom || 'N/A'}</p>
            <p><strong>Livreur:</strong> ${bonLivraison.livreurId?.nom || ''} ${bonLivraison.livreurId?.prenom || ''}</p>
            <p><strong>Statut:</strong> ${bonLivraison.statut}</p>
            <p><strong>Montant:</strong> ${bonLivraison.montantTotal?.toFixed(2) || '0.00'} DT</p>
          </div>

          <div style="margin-bottom: 20px;">
            <p>${message || `Veuillez trouver ci-joint le bon de livraison ${bonLivraison.numero}.`}</p>
          </div>

          <div style="border-top: 1px solid #ddd; padding-top: 15px; margin-top: 20px;">
            <p style="margin: 0; color: #666; font-size: 12px;">${emailSignature.replace(/\n/g, '<br>')}</p>
          </div>
        </div>
      `,
      attachments: [
        {
          filename: `bon-livraison-${bonLivraison.numero}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf'
        }
      ]
    };

    await transporter.sendMail(mailOptions);
    console.log("Email sent successfully to:", typeof recipients === 'object' ? recipients.join(', ') : recipients);

    res.status(200).json({
      message: "Email sent successfully",
      to,
      subject: mailOptions.subject
    });
  } catch (error) {
    console.error("Error sending email for bon de livraison:", error.message);
    res.status(500).json({ error: "Error while sending email for bon de livraison", details: error.message });
  }
});

router.get('/bon-livraisons', canAccessBonLivraison, async (req, res) => {
    try {
        let query = {};

        if (req.userRole === 'RESPONSABLE') {
            query.responsableId = req.userId;
        } else if (req.userRole === 'VENDEUR') {
            const vendeur = await User.findById(req.userId).populate('responsables');
            if (vendeur && vendeur.responsables && vendeur.responsables.length > 0) {
                const responsableIds = vendeur.responsables.map(r => r._id);
                query.$or = [
                    { vendeurId: req.userId },
                    { responsableId: { $in: responsableIds } }
                ];
            } else {
                query.vendeurId = req.userId;
            }
        }

        const { statut, livreurId, clientId, dateDebut, dateFin, search } = req.query;

        if (statut) {
            query.statut = statut;
        }
        if (livreurId) {
            query.livreurId = livreurId;
        }
        if (clientId) {
            query.clientId = clientId;
        }
        if (dateDebut || dateFin) {
            query.dateLivraison = {};
            if (dateDebut) query.dateLivraison.$gte = new Date(dateDebut);
            if (dateFin) query.dateLivraison.$lte = new Date(dateFin);
        }
        if (search) {
            query.$or = [
                { numero: { $regex: search, $options: 'i' } },
                { 'adresseLivraison.adresse': { $regex: search, $options: 'i' } },
                { notes: { $regex: search, $options: 'i' } }
            ];
        }

        const bonLivraisons = await BonLivraison.find(query)
            .populate('clientId', 'nom email telephone adresse')
            .populate('livreurId', 'nom prenom telephone vehicule')
            .populate('vendeurId', 'nom prenom')
            .populate('responsableId', 'nom prenom')
            .populate('factureId', 'numero')
            .populate('devisId', 'numéro')
            .sort({ dateCreation: -1 });

        res.status(200).json(bonLivraisons);
    } catch (error) {
        console.error('Erreur lors de la récupération des bons de livraison:', error);
        res.status(500).json({ message: 'Erreur serveur lors de la récupération des bons de livraison' });
    }
});

router.get('/bon-livraisons/:id', canAccessBonLivraison, async (req, res) => {
    try {
        const bonLivraison = await BonLivraison.findById(req.params.id)
            .populate('clientId', 'nom email telephone adresse')
            .populate('livreurId', 'nom prenom telephone vehicule')
            .populate('vendeurId', 'nom prenom')
            .populate('responsableId', 'nom prenom')
            .populate('factureId', 'numero')
            .populate('devisId', 'numéro')
            .populate('lignes.produitId', 'nom description');

        if (!bonLivraison) {
            return res.status(404).json({ message: 'Bon de livraison non trouvé' });
        }

        if (req.userRole === 'RESPONSABLE' && bonLivraison.responsableId._id.toString() !== req.userId) {
            return res.status(403).json({ message: 'Accès non autorisé à ce bon de livraison' });
        }
        if (req.userRole === 'VENDEUR' && bonLivraison.vendeurId && bonLivraison.vendeurId._id.toString() !== req.userId) {
            const vendeur = await User.findById(req.userId).populate('responsables');
            const responsableIds = vendeur.responsables.map(r => r._id.toString());
            if (!responsableIds.includes(bonLivraison.responsableId._id.toString())) {
                return res.status(403).json({ message: 'Accès non autorisé à ce bon de livraison' });
            }
        }

        res.status(200).json(bonLivraison);
    } catch (error) {
        console.error('Erreur lors de la récupération du bon de livraison:', error);
        res.status(500).json({ message: 'Erreur serveur lors de la récupération du bon de livraison' });
    }
});

router.post('/bon-livraisons', canAccessBonLivraison, async (req, res) => {
    try {
        console.log('📦 Données reçues pour création bon de livraison:', JSON.stringify(req.body, null, 2));

        const {
            clientId,
            livreurId,
            factureId,
            devisId,
            dateLivraison,
            heureDepart,
            heureArrivee,
            lignes,
            adresseLivraison,
            notes,
            tracking,
            montantTotal,
            montantHT,
            montantTTC,
            tauxTVA,
            statut
        } = req.body;

        const validationErrors = [];

        if (!clientId) {
            validationErrors.push('Le client est obligatoire');
        }
        if (!livreurId) {
            validationErrors.push('Le livreur est obligatoire');
        }
        if (!dateLivraison) {
            validationErrors.push('La date de livraison est obligatoire');
        }
        if (!lignes || lignes.length === 0) {
            validationErrors.push('Au moins une ligne de produit est obligatoire');
        }
        if (!adresseLivraison || !adresseLivraison.adresse) {
            validationErrors.push('L\'adresse de livraison est obligatoire');
        }

        if (validationErrors.length > 0) {
            return res.status(400).json({
                message: 'Données manquantes ou invalides',
                errors: validationErrors
            });
        }

        const livreur = await Livreur.findById(livreurId);
        if (!livreur) {
            return res.status(404).json({ message: 'Livreur non trouvé' });
        }
        if (!livreur.estDisponible()) {
            return res.status(400).json({ message: 'Le livreur sélectionné n\'est pas disponible' });
        }

        const client = await Client.findById(clientId);
        if (!client) {
            return res.status(404).json({ message: 'Client non trouvé' });
        }

        let responsableId;
        if (req.userRole === 'RESPONSABLE') {
            responsableId = req.userId;
        } else if (req.userRole === 'VENDEUR') {
            const vendeur = await User.findById(req.userId).populate('responsables');
            if (vendeur && vendeur.responsables && vendeur.responsables.length > 0) {
                responsableId = vendeur.responsables[0]._id;
            } else {
                return res.status(400).json({ message: 'Vendeur non associé à un responsable' });
            }
        }

        const numero = await BonLivraison.genererNumero(responsableId);

        const nouveauBonLivraison = new BonLivraison({
            numero,
            clientId,
            livreurId,
            vendeurId: req.userRole === 'VENDEUR' ? req.userId : undefined,
            responsableId,
            factureId,
            devisId,
            dateLivraison,
            heureDepart,
            heureArrivee,
            lignes,
            statut: statut || 'EN_PREPARATION',
            adresseLivraison: adresseLivraison || {
                adresse: client.adresse,
                ville: client.ville,
                codePostal: client.codePostal
            },
            montantTotal: montantTotal || 0,
            montantHT: montantHT || 0,
            montantTTC: montantTTC || montantTotal || 0,
            tauxTVA: tauxTVA || 19,
            notes,
            tracking
        });

        const bonLivraisonSauvegarde = await nouveauBonLivraison.save();
        await bonLivraisonSauvegarde.populate([
            { path: 'clientId', select: 'nom email telephone adresse' },
            { path: 'livreurId', select: 'nom prenom telephone vehicule' },
            { path: 'vendeurId', select: 'nom prenom' },
            { path: 'responsableId', select: 'nom prenom' }
        ]);

        res.status(201).json({
            message: 'Bon de livraison créé avec succès',
            bonLivraison: bonLivraisonSauvegarde
        });
    } catch (error) {
        console.error('Erreur lors de la création du bon de livraison:', error);
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Données invalides',
                errors: Object.values(error.errors).map(e => e.message)
            });
        }
        res.status(500).json({ message: 'Erreur serveur lors de la création du bon de livraison' });
    }
});

router.put('/bon-livraisons/:id', canAccessBonLivraison, async (req, res) => {
    try {
        const bonLivraison = await BonLivraison.findById(req.params.id);

        if (!bonLivraison) {
            return res.status(404).json({ message: 'Bon de livraison non trouvé' });
        }

        if (req.userRole === 'RESPONSABLE' && bonLivraison.responsableId.toString() !== req.userId) {
            return res.status(403).json({ message: 'Accès non autorisé à ce bon de livraison' });
        }
        if (req.userRole === 'VENDEUR' && bonLivraison.vendeurId && bonLivraison.vendeurId.toString() !== req.userId) {
            const vendeur = await User.findById(req.userId).populate('responsables');
            const responsableIds = vendeur.responsables.map(r => r._id.toString());
            if (!responsableIds.includes(bonLivraison.responsableId.toString())) {
                return res.status(403).json({ message: 'Accès non autorisé à ce bon de livraison' });
            }
        }

        const {
            livreurId,
            dateLivraison,
            heureDepart,
            heureArrivee,
            lignes,
            statut,
            adresseLivraison,
            signatureClient,
            notes,
            observationsLivreur,
            motifEchec,
            tracking,
            photosLivraison
        } = req.body;

        if (livreurId && livreurId !== bonLivraison.livreurId.toString()) {
            const livreur = await Livreur.findById(livreurId);
            if (!livreur) {
                return res.status(404).json({ message: 'Livreur non trouvé' });
            }
            if (!livreur.estDisponible()) {
                return res.status(400).json({ message: 'Le livreur sélectionné n\'est pas disponible' });
            }
            bonLivraison.livreurId = livreurId;
        }

        if (dateLivraison) bonLivraison.dateLivraison = dateLivraison;
        if (heureDepart !== undefined) bonLivraison.heureDepart = heureDepart;
        if (heureArrivee !== undefined) bonLivraison.heureArrivee = heureArrivee;
        if (lignes) bonLivraison.lignes = lignes;
        if (statut) bonLivraison.statut = statut;
        if (adresseLivraison) bonLivraison.adresseLivraison = { ...bonLivraison.adresseLivraison, ...adresseLivraison };
        if (signatureClient) bonLivraison.signatureClient = signatureClient;
        if (notes !== undefined) bonLivraison.notes = notes;
        if (observationsLivreur !== undefined) bonLivraison.observationsLivreur = observationsLivreur;
        if (motifEchec !== undefined) bonLivraison.motifEchec = motifEchec;
        if (tracking) bonLivraison.tracking = { ...bonLivraison.tracking, ...tracking };
        if (photosLivraison) bonLivraison.photosLivraison = photosLivraison;

        const bonLivraisonMisAJour = await bonLivraison.save();
        await bonLivraisonMisAJour.populate([
            { path: 'clientId', select: 'nom email telephone adresse' },
            { path: 'livreurId', select: 'nom prenom telephone vehicule' },
            { path: 'vendeurId', select: 'nom prenom' },
            { path: 'responsableId', select: 'nom prenom' }
        ]);

        if (statut && (statut === 'LIVREE' || statut === 'ECHEC')) {
            const livreur = await Livreur.findById(bonLivraison.livreurId);
            if (livreur) {
                await livreur.mettreAJourStatistiques(statut === 'LIVREE');
            }
        }

        res.status(200).json({
            message: 'Bon de livraison mis à jour avec succès',
            bonLivraison: bonLivraisonMisAJour
        });
    } catch (error) {
        console.error('Erreur lors de la mise à jour du bon de livraison:', error);
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Données invalides',
                errors: Object.values(error.errors).map(e => e.message)
            });
        }
        res.status(500).json({ message: 'Erreur serveur lors de la mise à jour du bon de livraison' });
    }
});

router.delete('/bon-livraisons/:id', canAccessBonLivraison, async (req, res) => {
    try {
        const bonLivraison = await BonLivraison.findById(req.params.id);

        if (!bonLivraison) {
            return res.status(404).json({ message: 'Bon de livraison non trouvé' });
        }

        if (req.userRole === 'RESPONSABLE' && bonLivraison.responsableId.toString() !== req.userId) {
            return res.status(403).json({ message: 'Accès non autorisé à ce bon de livraison' });
        }
        if (req.userRole === 'VENDEUR' && bonLivraison.vendeurId && bonLivraison.vendeurId.toString() !== req.userId) {
            const vendeur = await User.findById(req.userId).populate('responsables');
            const responsableIds = vendeur.responsables.map(r => r._id.toString());
            if (!responsableIds.includes(bonLivraison.responsableId.toString())) {
                return res.status(403).json({ message: 'Accès non autorisé à ce bon de livraison' });
            }
        }

        if (!['EN_PREPARATION', 'ANNULEE'].includes(bonLivraison.statut)) {
            return res.status(400).json({
                message: 'Impossible de supprimer un bon de livraison en cours ou terminé'
            });
        }

        await BonLivraison.findByIdAndDelete(req.params.id);

        res.status(200).json({ message: 'Bon de livraison supprimé avec succès' });
    } catch (error) {
        console.error('Erreur lors de la suppression du bon de livraison:', error);
        res.status(500).json({ message: 'Erreur serveur lors de la suppression du bon de livraison' });
    }
});

router.get('/bon-livraisons/statistiques', canAccessBonLivraison, async (req, res) => {
    try {
        let query = {};

        if (req.userRole === 'RESPONSABLE') {
            query.responsableId = req.userId;
        } else if (req.userRole === 'VENDEUR') {
            const vendeur = await User.findById(req.userId).populate('responsables');
            if (vendeur && vendeur.responsables && vendeur.responsables.length > 0) {
                const responsableIds = vendeur.responsables.map(r => r._id);
                query.$or = [
                    { vendeurId: req.userId },
                    { responsableId: { $in: responsableIds } }
                ];
            } else {
                query.vendeurId = req.userId;
            }
        }

        const { dateDebut, dateFin } = req.query;
        if (dateDebut || dateFin) {
            query.dateLivraison = {};
            if (dateDebut) query.dateLivraison.$gte = new Date(dateDebut);
            if (dateFin) query.dateLivraison.$lte = new Date(dateFin);
        }

        const statistiques = await BonLivraison.aggregate([
            { $match: query },
            {
                $group: {
                    _id: null,
                    totalLivraisons: { $sum: 1 },
                    livraisonsReussies: {
                        $sum: { $cond: [{ $eq: ['$statut', 'LIVREE'] }, 1, 0] }
                    },
                    livraisonsEchouees: {
                        $sum: { $cond: [{ $eq: ['$statut', 'ECHEC'] }, 1, 0] }
                    },
                    livraisonsEnCours: {
                        $sum: { $cond: [{ $eq: ['$statut', 'EN_COURS'] }, 1, 0] }
                    },
                    montantTotalLivre: { $sum: '$montantTotal' },
                    montantMoyen: { $avg: '$montantTotal' }
                }
            }
        ]);

        const stats = statistiques[0] || {
            totalLivraisons: 0,
            livraisonsReussies: 0,
            livraisonsEchouees: 0,
            livraisonsEnCours: 0,
            montantTotalLivre: 0,
            montantMoyen: 0
        };

        stats.tauxReussite = stats.totalLivraisons > 0
            ? Math.round((stats.livraisonsReussies / stats.totalLivraisons) * 100)
            : 0;

        res.status(200).json(stats);
    } catch (error) {
        console.error('Erreur lors de la récupération des statistiques:', error);
        res.status(500).json({ message: 'Erreur serveur lors de la récupération des statistiques' });
    }
});

router.put('/bon-livraisons/:id/statut', canAccessBonLivraison, async (req, res) => {
    try {
        const { statut, motifEchec, observationsLivreur } = req.body;

        if (!statut) {
            return res.status(400).json({ message: 'Le statut est obligatoire' });
        }

        const bonLivraison = await BonLivraison.findById(req.params.id);
        if (!bonLivraison) {
            return res.status(404).json({ message: 'Bon de livraison non trouvé' });
        }

        bonLivraison.statut = statut;
        if (motifEchec) bonLivraison.motifEchec = motifEchec;
        if (observationsLivreur) bonLivraison.observationsLivreur = observationsLivreur;

        await bonLivraison.save();

        if (statut === 'LIVREE' || statut === 'ECHEC') {
            const livreur = await Livreur.findById(bonLivraison.livreurId);
            if (livreur) {
                await livreur.mettreAJourStatistiques(statut === 'LIVREE');
            }
        }

        res.status(200).json({
            message: 'Statut mis à jour avec succès',
            bonLivraison
        });
    } catch (error) {
        console.error('Erreur lors de la mise à jour du statut:', error);
        res.status(500).json({ message: 'Erreur serveur lors de la mise à jour du statut' });
    }
});

const generateBonLivraisonPDF = async (bonLivraison) => {
  return new Promise(async (resolve, reject) => {
    try {
      console.log('🔍 Starting PDF generation for bon de livraison:', bonLivraison.numero);
      console.log('🔍 Bon de livraison data:', {
        id: bonLivraison._id,
        numero: bonLivraison.numero,
        clientId: bonLivraison.clientId?._id,
        clientNom: bonLivraison.clientId?.nom,
        livreurId: bonLivraison.livreurId?._id,
        livreurNom: bonLivraison.livreurId?.nom,
        lignesCount: bonLivraison.lignes?.length
      });

      const ResponsableTemplate = require('../models/ResponsableTemplateModel');
      const BaseTemplate = require('../models/BaseTemplateModel');
      const Parametres = require('../models/ParametresModel');

      let responsableTemplate = null;
      let baseTemplate = null;
      let params = await Parametres.findOne();

      let entrepriseId = null;

      if (bonLivraison.responsableId) {
        entrepriseId = bonLivraison.responsableId;
        console.log('PDF: Using responsableId as entrepriseId:', entrepriseId);
      }

      if (entrepriseId) {
        responsableTemplate = await ResponsableTemplate.findOne({ responsableId: entrepriseId });
        console.log('PDF: Found responsable template:', responsableTemplate);
      }

      baseTemplate = await BaseTemplate.findOne();
      console.log('PDF: Found base template:', baseTemplate);

      const doc = new PDFDocument({ margin: 50 });
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });

      let companyName = "Votre Entreprise";
      let companyAddress = "Adresse de l'entreprise";
      let companyPhone = "Téléphone";
      let companyEmail = "email@entreprise.com";
      let primaryColor = "#1976d2";

      if (params) {
        companyName = params.nomEntreprise || companyName;
        companyAddress = params.adresseEntreprise || companyAddress;
        companyPhone = params.telephoneEntreprise || companyPhone;
        companyEmail = params.emailEntreprise || companyEmail;
      }

      if (responsableTemplate) {
        primaryColor = responsableTemplate.couleurPrimaire || primaryColor;
      } else if (baseTemplate) {
        primaryColor = baseTemplate.couleurPrimaire || primaryColor;
      }

      doc.fontSize(20).fillColor(primaryColor).text('BON DE LIVRAISON', 50, 50);
      doc.fontSize(12).fillColor('black');

      doc.text(companyName, 350, 50);
      doc.text(companyAddress, 350, 65);
      doc.text(`Tél: ${companyPhone}`, 350, 80);
      doc.text(`Email: ${companyEmail}`, 350, 95);

      doc.text(`Numéro: ${bonLivraison.numero || 'N/A'}`, 50, 120);
      doc.text(`Date: ${bonLivraison.dateLivraison ? new Date(bonLivraison.dateLivraison).toLocaleDateString('fr-FR') : 'À définir'}`, 50, 135);
      doc.text(`Statut: ${bonLivraison.statut || 'EN_PREPARATION'}`, 50, 150);

      console.log('PDF Generation - Client data:', bonLivraison.clientId);
      console.log('PDF Generation - Livreur data:', bonLivraison.livreurId);

      doc.text('LIVRER À:', 50, 180);
      doc.text(`${bonLivraison.clientId?.nom || 'N/A'}`, 50, 195);
      if (bonLivraison.adresseLivraison) {
        doc.text(`${bonLivraison.adresseLivraison.adresse || ''}`, 50, 210);
        doc.text(`${bonLivraison.adresseLivraison.ville || ''} ${bonLivraison.adresseLivraison.codePostal || ''}`, 50, 225);
      }

      doc.text('LIVREUR:', 350, 180);
      doc.text(`${bonLivraison.livreurId?.nom || ''} ${bonLivraison.livreurId?.prenom || ''}`, 350, 195);
      doc.text(`Tél: ${bonLivraison.livreurId?.telephone || 'N/A'}`, 350, 210);

      const tableTop = 270;
      doc.text('Description', 50, tableTop);
      doc.text('Qté Cmd', 200, tableTop);
      doc.text('Qté Livrée', 270, tableTop);
      doc.text('Prix Unit.', 350, tableTop);
      doc.text('Total', 450, tableTop);

      doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

      let yPosition = tableTop + 30;
      let totalAmount = 0;

      if (bonLivraison.lignes && bonLivraison.lignes.length > 0) {
        bonLivraison.lignes.forEach((ligne) => {
          const montantLigne = (ligne.quantiteLivree || 0) * (ligne.prixUnitaire || 0);
          totalAmount += montantLigne;

          doc.text(ligne.nomProduit || ligne.description || 'Produit', 50, yPosition);
          doc.text((ligne.quantiteCommandee || 0).toString(), 200, yPosition);
          doc.text((ligne.quantiteLivree || 0).toString(), 270, yPosition);
          doc.text(`${(ligne.prixUnitaire || 0).toFixed(2)} DT`, 350, yPosition);
          doc.text(`${montantLigne.toFixed(2)} DT`, 450, yPosition);

          yPosition += 20;
        });
      }

      doc.moveTo(50, yPosition + 10).lineTo(550, yPosition + 10).stroke();
      doc.fontSize(14).text(`TOTAL: ${(bonLivraison.montantTotal || totalAmount).toFixed(2)} DT`, 400, yPosition + 20);

      if (bonLivraison.notes) {
        doc.fontSize(12).text('Notes:', 50, yPosition + 60);
        doc.text(bonLivraison.notes, 50, yPosition + 75);
      }

      doc.text('Signature du client:', 50, yPosition + 120);
      doc.rect(50, yPosition + 140, 200, 50).stroke();

      doc.text('Signature du livreur:', 350, yPosition + 120);
      doc.rect(350, yPosition + 140, 200, 50).stroke();

      doc.fontSize(10).text(`Document généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}`, 50, yPosition + 220);

      console.log('✅ PDF generation completed successfully');
      doc.end();
    } catch (error) {
      console.error('Error generating PDF:', error);
      reject(error);
    }
  });
};

module.exports = router;
