const express = require('express');
const router = express.Router();
const Entreprise = require('../models/EntrepriseModel');
const ResponsableEntreprise = require('../models/ResponsableEntrepriseModel');
const { verifyToken, isResponsable } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

router.get('/company-profile', async (req, res) => {
  try {
    const company = await Entreprise.find();
    if (!company || company.length === 0) {
      return res.status(404).json({ message: "Aucun profil d'entreprise trouvé" });
    }
    res.status(200).json(company[0]);
  } catch (error) {
    console.error('Error fetching company profile:', error);
    res.status(500).json({ error: 'Error fetching company profile' });
  }
});

router.post('/company-profile', upload.fields([{ name: 'logo' }, { name: 'signature' }]), async (req, res) => {
  try {
    const data = req.body;
    const logoFile = req.files?.logo ? `/uploads/${req.files.logo[0].filename}` : data.logo;
    const signatureFile = req.files?.signature ? `/uploads/${req.files.signature[0].filename}` : data.signature;

    const companyData = {
      nom: data.nom || '',
      raisonSociale: data.raisonSociale || '',
      numéroFiscal: data.numéroFiscal || '',
      numéroTVA: data.numéroTVA || '',
      formeJuridique: data.formeJuridique || '',
      capitalSocial: data.capitalSocial || '',
      adresse: data.adresse || '',
      codePostal: data.codePostal || '',
      ville: data.ville || '',
      pays: data.pays || 'France',
      telephone: data.telephone || '',
      email: data.email || '',
      siteWeb: data.siteWeb || '',
      nomContact: data.nomContact || '',
      emailContact: data.emailContact || '',
      telephoneContact: data.telephoneContact || '',
      prefixeFacture: data.prefixeFacture || 'FACT-',
      prefixeDevis: data.prefixeDevis || 'DEV-',
      prochainNumeroFacture: data.prochainNumeroFacture || 1,
      prochainNumeroDevis: data.prochainNumeroDevis || 1,
      tauxTVA: data.tauxTVA || 20,
      delaiPaiement: data.delaiPaiement || 30,
      mentionsLegales: data.mentionsLegales || '',
      piedPage: data.piedPage || 'Merci pour votre confiance',
      nomBanque: data.nomBanque || '',
      titulaireCompte: data.titulaireCompte || '',
      iban: data.iban || '',
      bicSwift: data.bicSwift || '',
      couleurPrincipale: data.couleurPrincipale || '#1976D2',
      couleurSecondaire: data.couleurSecondaire || '#F5F5F5',
      logo: logoFile || '',
      signature: signatureFile || '',
      signatureElectronique: data.signatureElectronique === 'true',
      paiementEnLigne: data.paiementEnLigne === 'true',
      notifications: data.notifications === 'true',
      rappelsAutomatiques: data.rappelsAutomatiques === 'true',
      theme: data.theme || 'light',
      numerotationChronologique: data.numerotationChronologique === 'true',
    };

    const existingCompany = await Entreprise.findOne();
    let updatedCompany;

    if (existingCompany) {
      updatedCompany = await Entreprise.findOneAndUpdate({}, companyData, { new: true });
    } else {
      updatedCompany = new Entreprise(companyData);
      await updatedCompany.save();
    }

    res.status(200).json(updatedCompany);
  } catch (error) {
    console.error('Error updating company profile:', error);
    res.status(500).json({ error: 'Error updating company profile' });
  }
});

router.post('/upload/logo', upload.single('logo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No logo file uploaded' });
    }
    const logoUrl = `/uploads/${req.file.filename}`;
    res.status(200).json({ url: logoUrl });
  } catch (error) {
    console.error('Error uploading logo:', error);
    res.status(500).json({ error: 'Error uploading logo' });
  }
});

router.post('/upload/signature', upload.single('signature'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No signature file uploaded' });
    }
    const signatureUrl = `/uploads/${req.file.filename}`;
    res.status(200).json({ url: signatureUrl });
  } catch (error) {
    console.error('Error uploading signature:', error);
    res.status(500).json({ error: 'Error uploading signature' });
  }
});

router.get('/entreprise/profile', verifyToken, isResponsable, async (req, res) => {
  try {
    const userId = req.userId;

    const company = await ResponsableEntreprise.findOne({ responsableId: userId });

    if (!company) {
      return res.status(200).json({
        nom: "",
        adresse: "",
        telephone: "",
        numeroFiscal: "",
      });
    }

    res.status(200).json({
      nom: company.nom || "",
      adresse: company.adresse || "",
      telephone: company.telephone || "",
      numeroFiscal: company.numeroFiscal || "",
    });
  } catch (error) {
    console.error('Error fetching company profile:', error);
    res.status(500).json({ error: 'Error fetching profile' });
  }
});

router.put('/entreprise/profile', verifyToken, isResponsable, async (req, res) => {
  try {
    const { nom, adresse, telephone, numeroFiscal } = req.body;
    const userId = req.userId;

    const existingCompany = await ResponsableEntreprise.findOne({ responsableId: userId });
    let updatedCompany;

    const companyData = {
      nom: nom || '',
      adresse: adresse || '',
      telephone: telephone || '',
      numeroFiscal: numeroFiscal || '',
      responsableId: userId,
    };

    if (existingCompany) {
      updatedCompany = await ResponsableEntreprise.findOneAndUpdate(
        { responsableId: userId },
        companyData,
        { new: true }
      );
    } else {
      updatedCompany = new ResponsableEntreprise(companyData);
      await updatedCompany.save();
    }

    res.status(200).json({
      nom: updatedCompany.nom || "",
      adresse: updatedCompany.adresse || "",
      telephone: updatedCompany.telephone || "",
      numeroFiscal: updatedCompany.numeroFiscal || "",
    });
  } catch (error) {
    console.error('Error updating company profile:', error);
    res.status(500).json({ error: 'Error updating profile' });
  }
});

module.exports = router;