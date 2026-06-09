const express = require("express");
const router = express.Router();
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const Facture = require("../models/FactureModel");
const User = require("../models/UserModel");
const Client = require("../models/ClientModel");
const PDFDocument = require('pdfkit');
const dotenv = require('dotenv');
const { renderTTNDocument } = require('../utils/ttnRenderer');

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'votre-cle-secrete-pour-jwt';

// Middleware de vérification du token
const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token non fourni' });
    }
    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (err) return res.status(401).json({ error: 'Token invalide' });
      req.userId = decoded.userId;
      req.userRole = decoded.role;
      next();
    });
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur lors de la vérification du token' });
  }
};

// Formatage date français (JJ/MM/AAAA)
const formatDateFr = (date) => {
  if (!date) return '03/04/2015';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '03/04/2015'; // Fallback sécurisé si date invalide
  const jour = String(d.getDate()).padStart(2, '0');
  const mois = String(d.getMonth() + 1).padStart(2, '0');
  const annee = d.getFullYear();
  return `${jour}/${mois}/${annee}`;
};

// Convertir un nombre en lettres (français)
const nombreEnLettres = (nombre) => {
  const unites = ['ZÉRO', 'UN', 'DEUX', 'TROIS', 'QUATRE', 'CINQ', 'SIX', 'SEPT', 'HUIT', 'NEUF', 'DIX', 'ONZE', 'DOUZE', 'TREIZE', 'QUATORZE', 'QUINZE', 'SEIZE', 'DIX-SEPT', 'DIX-HUIT', 'DIX-NEUF'];
  const dizaines = ['', 'DIX', 'VINGT', 'TRENTE', 'QUARANTE', 'CINQUANTE', 'SOIXANTE', 'SOIXANTE-DIX', 'QUATRE-VINGT', 'QUATRE-VINGT-DIX'];

  const convertir = (n) => {
    if (n < 20) return unites[n];
    if (n < 100) {
      let unite = n % 10;
      let dizaine = Math.floor(n / 10);
      if (unite === 0) return dizaines[dizaine];
      if (dizaine === 7 || dizaine === 9) return dizaines[dizaine] + '-' + unites[unite];
      if (dizaine === 8 && unite === 1) return 'QUATRE-VINGT-UN';
      if (dizaine === 8) return 'QUATRE-VINGT-' + unites[unite];
      return dizaines[dizaine] + '-' + unites[unite];
    }
    if (n < 1000) {
      let centaine = Math.floor(n / 100);
      let reste = n % 100;
      if (reste === 0) {
        if (centaine === 1) return 'CENT';
        return unites[centaine] + ' CENT';
      }
      if (centaine === 1) return 'CENT ' + convertir(reste);
      return unites[centaine] + ' CENT ' + convertir(reste);
    }
    if (n < 1000000) {
      let millier = Math.floor(n / 1000);
      let reste = n % 1000;
      if (reste === 0) {
        if (millier === 1) return 'MILLE';
        return convertir(millier) + ' MILLE';
      }
      if (millier === 1) return 'MILLE ' + convertir(reste);
      return convertir(millier) + ' MILLE ' + convertir(reste);
    }
    return n.toString();
  };
  return convertir(Math.floor(nombre));
};

// Génération automatique du numéro de facture
const genererNumeroFacture = async () => {
  try {
    const Entreprise = require('../models/EntrepriseModel');
    const entreprise = await Entreprise.findOne();
    const prefixe = entreprise?.prefixeFacture || "FACT-";
    let numeroSuivant = entreprise?.prochainNumeroFacture || 1;

    const date = new Date();
    const annee = date.getFullYear().toString();
    let numero;
    let factureExistante;

    // Utilisation d'une boucle while au lieu de la récursivité pour éviter les boucles infinies
    do {
      const numeroFormate = String(numeroSuivant).padStart(4, '0');
      numero = `${prefixe}${annee}-${numeroFormate}`;
      factureExistante = await Facture.findOne({ numero });
      if (factureExistante) {
        numeroSuivant++;
      }
    } while (factureExistante);

    if (entreprise) {
      entreprise.prochainNumeroFacture = numeroSuivant + 1;
      await entreprise.save();
    }
    return numero;
  } catch (error) {
    console.error("Erreur génération numéro:", error);
    const date = new Date();
    const annee = date.getFullYear().toString();
    const total = await Facture.countDocuments();
    return `FACT-${annee}-${String(total + 1).padStart(4, '0')}`;
  }
};


// ==================== GÉNÉRATION PDF (via renderer partagé TTN) ====================
const genererPDFFacture = async (facture) => {
  const lignes = (facture.lignes || []).map(l => ({
    code: l.code || 'SRV001',
    designation: l.description || l.designation || 'Prestation de service',
    quantite: parseFloat(l.quantite) || 1,
    tauxTVA: parseFloat(l.tauxTVA) || 12,
    prixUnitaire: parseFloat(l.prixUnitaire) || 0,
  }));

  return renderTTNDocument({
    type: 'facture',
    numero: facture.numero,
    dateEmission: facture.dateEmission,
    periodeDebut: facture.periodeDebut,
    periodeFin: facture.periodeFin,
    dateLimitePaiement: facture.dateLimitePaiement,
    refUnique: facture.referenceUnique || String(facture._id || ''),
    client: {
      nom: facture.clientId?.nom || facture.clientId?.raisonSociale || 'Client',
      codeClient: facture.clientId?.codeClient || 'N/A',
      matriculeFiscal: facture.clientId?.matriculeFiscal || 'N/A',
      modeConnexion: facture.clientId?.modeConnexion || 'SMTP',
      rangCompte: facture.clientId?.rangCompte || 'NP',
      profil: facture.clientId?.profil || 'Banques',
    },
    lignes,
  });
};

// ==================== ROUTES API ====================

// Créer une facture
router.post("/factures", verifyToken, async (req, res) => {
  try {
    const donneesFacture = req.body;
    if (!donneesFacture.numero) {
      donneesFacture.numero = await genererNumeroFacture();
    }
    const nouvelleFacture = new Facture(donneesFacture);
    await nouvelleFacture.save();
    res.status(201).json({ message: "Facture ajoutée avec succès", facture: nouvelleFacture });
  } catch (erreur) {
    res.status(500).json({ error: "Erreur lors de l'ajout de la facture", details: erreur.message });
  }
});

// Obtenir toutes les factures
router.get("/factures", verifyToken, async (req, res) => {
  try {
    const factures = await Facture.find().populate("clientId").sort({ dateEmission: -1 });
    res.status(200).json(factures);
  } catch (erreur) {
    res.status(500).json({ error: "Erreur lors de la récupération des factures" });
  }
});

// Obtenir une facture par ID
router.get("/factures/:id", verifyToken, async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id).populate("clientId");
    if (!facture) return res.status(404).json({ error: "Facture non trouvée" });
    res.status(200).json(facture);
  } catch (erreur) {
    res.status(500).json({ error: "Erreur lors de la récupération de la facture" });
  }
});

// Mettre à jour une facture
router.put("/factures/:id", verifyToken, async (req, res) => {
  try {
    if (req.body.numero) delete req.body.numero;
    const facture = await Facture.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate("clientId");
    if (!facture) return res.status(404).json({ error: "Facture non trouvée" });
    res.status(200).json(facture);
  } catch (erreur) {
    res.status(500).json({ error: "Erreur lors de la mise à jour de la facture" });
  }
});

// Supprimer une facture
router.delete("/factures/:id", verifyToken, async (req, res) => {
  try {
    const facture = await Facture.findByIdAndDelete(req.params.id);
    if (!facture) return res.status(404).json({ error: "Facture non trouvée" });
    res.status(204).send();
  } catch (erreur) {
    res.status(500).json({ error: "Erreur lors de la suppression de la facture" });
  }
});

// Accepter une facture
router.put("/factures/:id/accepter", verifyToken, async (req, res) => {
  try {
    const { commentaires } = req.body;
    const facture = await Facture.findByIdAndUpdate(
      req.params.id,
      { statut: 'ACCEPTEE', commentaires },
      { new: true }
    ).populate("clientId");

    if (!facture) return res.status(404).json({ error: "Facture non trouvée" });
    res.status(200).json(facture);
  } catch (erreur) {
    res.status(500).json({ error: "Erreur lors de l'acceptation de la facture", details: erreur.message });
  }
});

// Refuser une facture
router.put("/factures/:id/refuser", verifyToken, async (req, res) => {
  try {
    const { motifRefus } = req.body;
    const facture = await Facture.findByIdAndUpdate(
      req.params.id,
      { statut: 'REFUSEE', commentaires: motifRefus },
      { new: true }
    ).populate("clientId");

    if (!facture) return res.status(404).json({ error: "Facture non trouvée" });
    res.status(200).json(facture);
  } catch (erreur) {
    res.status(500).json({ error: "Erreur lors du refus de la facture", details: erreur.message });
  }
});

// Enregistrer paiement
router.put("/factures/:id/paiement", verifyToken, async (req, res) => {
  try {
    const facture = await Facture.findByIdAndUpdate(
      req.params.id,
      { statut: 'PAYEE', datePaiement: new Date() },
      { new: true }
    ).populate("clientId");

    if (!facture) return res.status(404).json({ error: "Facture non trouvée" });
    res.status(200).json({ message: "Paiement enregistré avec succès", facture });
  } catch (erreur) {
    res.status(500).json({ error: "Erreur lors de l'enregistrement du paiement", details: erreur.message });
  }
});

// Générer XML
router.get("/factures/:id/xml", verifyToken, async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id).populate("clientId");
    if (!facture) return res.status(404).json({ error: "Facture non trouvée" });

    const date = new Date();
    const annee = date.getFullYear();
    const mois = String(date.getMonth() + 1).padStart(2, '0');
    const jour = String(date.getDate()).padStart(2, '0');

    let totalHT = 0;
    let lignesXML = '';

    if (facture.lignes && facture.lignes.length > 0) {
      lignesXML = facture.lignes.map((ligne, index) => {
        const quantite = parseFloat(ligne.quantite) || 1;
        const prixUnitaire = parseFloat(ligne.prixUnitaire) || 0;
        const tauxTVA = parseFloat(ligne.tauxTVA) || 12;
        const totalLigneHT = prixUnitaire * quantite;
        const montantLigneTVA = totalLigneHT * tauxTVA / 100;
        totalHT += totalLigneHT;

        const code = ligne.code || `LIG${String(index + 1).padStart(4, '0')}`;
        const designationXML = (ligne.description || ligne.designation || "Prestation de service").replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return `<LinSection>
<Lin>
<ItemIdentifier>${index + 1}</ItemIdentifier>
<LinImd lang="fr">
<ItemCode>${code}</ItemCode>
<ItemDescription>${designationXML}</ItemDescription>
</LinImd>
<LinQty>
<Quantity measurementUnit="UNIT">${quantite.toFixed(1)}</Quantity>
</LinQty>
<LinTax>
<TaxTypeName code="I-1602">TVA</TaxTypeName>
<TaxDetails>
<TaxRate>${tauxTVA}</TaxRate>
</TaxDetails>
</LinTax>
<LinMoa>
<MoaDetails>
<Moa amountTypeCode="I-183" currencyCodeList="ISO_4217">
<Amount currencyIdentifier="TND">${prixUnitaire.toFixed(3)}</Amount>
</Moa>
</MoaDetails>
<MoaDetails>
<Moa amountTypeCode="I-171" currencyCodeList="ISO_4217">
<Amount currencyIdentifier="TND">${prixUnitaire.toFixed(3)}</Amount>
</Moa>
</MoaDetails>
</LinMoa>
</Lin>
</LinSection>`;
      }).join('\n');
    } else {
      totalHT = facture.totalHT || 135.500;
      lignesXML = `<LinSection>
<Lin>
<ItemIdentifier>1</ItemIdentifier>
<LinImd lang="fr">
<ItemCode>DDM</ItemCode>
<ItemDescription>Dossier DDM</ItemDescription>
</LinImd>
<LinQty>
<Quantity measurementUnit="UNIT">1.0</Quantity>
</LinQty>
<LinTax>
<TaxTypeName code="I-1602">TVA</TaxTypeName>
<TaxDetails>
<TaxRate>12</TaxRate>
</TaxDetails>
</LinTax>
<LinMoa>
<MoaDetails>
<Moa amountTypeCode="I-183" currencyCodeList="ISO_4217">
<Amount currencyIdentifier="TND">135.500</Amount>
</Moa>
</MoaDetails>
<MoaDetails>
<Moa amountTypeCode="I-171" currencyCodeList="ISO_4217">
<Amount currencyIdentifier="TND">135.500</Amount>
</Moa>
</MoaDetails>
</LinMoa>
</Lin>
</LinSection>`;
    }

    const totalTTC = facture.total || (totalHT + (totalHT * 12 / 100) + 0.500);
    const montantTVA = totalTTC - totalHT - 0.500;
    const dinars = Math.floor(totalTTC);
    const centimes = Math.round((totalTTC % 1) * 100);
    const montantLettresXML = `${nombreEnLettres(dinars)} DINARS ET ${nombreEnLettres(centimes)} MILLIMES`;

    const clientMatricule = facture.clientId?.matriculeFiscal || '0914089JAM000';
    const clientName = (facture.clientId?.nom || 'STE FRERE ET MOSAIQUE').replace(/&/g, '&amp;');
    const factureNum = facture.numero || '12016_2012';

    const contenuXML = `<?xml version="1.0" encoding="UTF-8"?>
<TEIF controlingAgency="TTN" version="1.8.8">
<InvoiceHeader>
<MessageSenderIdentifier type="I-01">0736202XAM000</MessageSenderIdentifier>
<MessageRecieverIdentifier type="I-01">${clientMatricule}</MessageRecieverIdentifier>
</InvoiceHeader>
<InvoiceBody>
<Bgm>
<DocumentIdentifier>${factureNum}</DocumentIdentifier>
<DocumentType code="I-11">Facture</DocumentType>
</Bgm>
<Dtm>
<DateText format="ddMMyy" functionCode="I-31">${jour}${mois}${String(annee).slice(-2)}</DateText>
<DateText format="ddMMyy-ddMMyy" functionCode="I-36">010512-310512</DateText>
<DateText format="ddMMyy" functionCode="I-32">${jour}${mois}${String(annee).slice(-2)}</DateText>
</Dtm>
<PartnerSection>
<PartnerDetails functionCode="I-62">
<Nad>
<PartnerIdentifier type="I-01">0736202XAM000</PartnerIdentifier>
<PartnerName nameType="Qualification">Tunisie TradeNet</PartnerName>
<PartnerAdresses lang="fr">
<AdressDescription>Lotissement El Khalij Les Berges du Lac</AdressDescription>
<Street>Rue du Lac Malaren</Street>
<CityName>Tunis</CityName>
<PostalCode>1053</PostalCode>
<Country codeList="ISO_3166-1">TN</Country>
</PartnerAdresses>
</Nad>
<RffSection>
<Reference refID="I-815">B154702000</Reference>
</RffSection>
<RffSection>
<Reference refID="I-816">SA</Reference>
</RffSection>
<CtaSection>
<Contact functionCode="I-94">
<ContactIdentifier>TTN</ContactIdentifier>
<ContactName>Tunisie TradeNet</ContactName>
</Contact>
<Communication>
<ComMeansType>I-101</ComMeansType>
<ComAdress>71 861 712</ComAdress>
</Communication>
</CtaSection>
<CtaSection>
<Contact functionCode="I-94">
<ContactIdentifier>TTN</ContactIdentifier>
<ContactName>Tunisie TradeNet</ContactName>
</Contact>
<Communication>
<ComMeansType>I-102</ComMeansType>
<ComAdress>71 861 141</ComAdress>
</Communication>
</CtaSection>
<CtaSection>
<Contact functionCode="I-94">
<ContactIdentifier>TTN</ContactIdentifier>
<ContactName>Tunisie TradeNet</ContactName>
</Contact>
<Communication>
<ComMeansType>I-104</ComMeansType>
<ComAdress>www.tradenet.com.tn</ComAdress>
</Communication>
</CtaSection>
</PartnerDetails>
<PartnerDetails functionCode="I-64">
<Nad>
<PartnerIdentifier type="I-01">${clientMatricule}</PartnerIdentifier>
<PartnerName nameType="Qualification">${clientName}</PartnerName>
<PartnerAdresses lang="fr">
<AdressDescription/>
<Street/>
<CityName>Tunis</CityName>
<PostalCode>1000</PostalCode>
<Country codeList="ISO_3166-1">TN</Country>
</PartnerAdresses>
</Nad>
<RffSection>
<Reference refID="I-81">${clientMatricule.substring(0, 8)}</Reference>
</RffSection>
<RffSection>
<Reference refID="I-811">SMTP</Reference>
</RffSection>
<RffSection>
<Reference refID="I-813">Tunis</Reference>
</RffSection>
<RffSection>
<Reference refID="I-812">P</Reference>
</RffSection>
<RffSection>
<Reference refID="I-814">41115530</Reference>
</RffSection>
</PartnerDetails>
</PartnerSection>
<PytSection>
<PytSectionDetails>
<Pyt>
<PaymentTearmsTypeCode>I-114</PaymentTearmsTypeCode>
<PaymentTearmsDescription>Les banques sont priees de payer au RIB suivant: 0410 5044 4047 0138 1036.</PaymentTearmsDescription>
</Pyt>
</PytSectionDetails>
<PytSectionDetails>
<Pyt>
<PaymentTearmsTypeCode>I-115</PaymentTearmsTypeCode>
<PaymentTearmsDescription>A Regler exclusivement au niveau des bureaux postaux sur presentation de la facture.</PaymentTearmsDescription>
</Pyt>
<PytFii functionCode="I-141">
<AccountHolder>
<AccountNumber>0120021241115530</AccountNumber>
<OwnerIdentifier>1B</OwnerIdentifier>
</AccountHolder>
<InstitutionIdentification nameCode="0760">
<BranchIdentifier>0760</BranchIdentifier>
<InstitutionName>La poste</InstitutionName>
</InstitutionIdentification>
</PytFii>
</PytSectionDetails>
</PytSection>
${lignesXML}
<InvoiceMoa>
<AmountDetails>
<Moa amountTypeCode="I-179" currencyCodeList="ISO_4217">
<Amount currencyIdentifier="TND">2000000</Amount>
</Moa>
</AmountDetails>
<AmountDetails>
<Moa amountTypeCode="I-180" currencyCodeList="ISO_4217">
<Amount currencyIdentifier="TND">${totalTTC.toFixed(3)}</Amount>
<AmountDescription lang="fr">${montantLettresXML}</AmountDescription>
</Moa>
</AmountDetails>
<AmountDetails>
<Moa amountTypeCode="I-176" currencyCodeList="ISO_4217">
<Amount currencyIdentifier="TND">${totalHT.toFixed(3)}</Amount>
</Moa>
</AmountDetails>
<AmountDetails>
<Moa amountTypeCode="I-182" currencyCodeList="ISO_4217">
<Amount currencyIdentifier="TND">${totalHT.toFixed(3)}</Amount>
</Moa>
</AmountDetails>
<AmountDetails>
<Moa amountTypeCode="I-181" currencyCodeList="ISO_4217">
<Amount currencyIdentifier="TND">${montantTVA.toFixed(3)}</Amount>
</Moa>
</AmountDetails>
</InvoiceMoa>
<InvoiceTax>
<InvoiceTaxDetails>
<Tax>
<TaxTypeName code="I-1601">droit de timbre</TaxTypeName>
<TaxDetails>
<TaxRate>0</TaxRate>
</TaxDetails>
</Tax>
<AmountDetails>
<Moa amountTypeCode="I-178" currencyCodeList="ISO_4217">
<Amount currencyIdentifier="TND">0.500</Amount>
</Moa>
</AmountDetails>
</InvoiceTaxDetails>
<InvoiceTaxDetails>
<Tax>
<TaxTypeName code="I-1602">TVA</TaxTypeName>
<TaxDetails>
<TaxRate>12.0</TaxRate>
</TaxDetails>
</Tax>
<AmountDetails>
<Moa amountTypeCode="I-177" currencyCodeList="ISO_4217">
<Amount currencyIdentifier="TND">${totalHT.toFixed(3)}</Amount>
</Moa>
</AmountDetails>
<AmountDetails>
<Moa amountTypeCode="I-178" currencyCodeList="ISO_4217">
<Amount currencyIdentifier="TND">${montantTVA.toFixed(3)}</Amount>
</Moa>
</AmountDetails>
</InvoiceTaxDetails>
</InvoiceTax>
</InvoiceBody>
<ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#" Id="SigFrs">
<ds:SignedInfo>
<ds:CanonicalizationMethod Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#"/>
<ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"/>
<ds:Reference Id="r-id-frs" Type="" URI="">
<ds:Transforms>
<ds:Transform Algorithm="http://www.w3.org/TR/1999/REC-xpath-19991116">
<ds:XPath>not(ancestor-or-self::ds:Signature)</ds:XPath>
</ds:Transform>
<ds:Transform Algorithm="http://www.w3.org/TR/1999/REC-xpath-19991116">
<ds:XPath>not(ancestor-or-self::RefTtnVal)</ds:XPath>
</ds:Transform>
<ds:Transform Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#"/>
</ds:Transforms>
<ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>
<ds:DigestValue>bCtqJZah+oGHv2z1bsUbJk2Q4/P+v0gFEvhr5I/is1E=</ds:DigestValue>
</ds:Reference>
</ds:SignedInfo>
<ds:SignatureValue Id="value-SigFrs">DpyejsAd...</ds:SignatureValue>
</ds:Signature>
</TEIF>`;

    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Content-Disposition', `attachment; filename="facture-${facture.numero}.xml"`);
    res.send(contenuXML);
  } catch (erreur) {
    res.status(500).json({ error: "Erreur lors de la génération du XML", details: erreur.message });
  }
});

// Générer QR Code
router.get("/factures/:id/qrcode", verifyToken, async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id).populate("clientId");
    if (!facture) return res.status(404).json({ error: "Facture non trouvée" });

    const totalTTC = facture.total || 152.260;
    const dateEmission = formatDateFr(facture.dateEmission) || '03/04/2015';
    const matriculeClient = facture.clientId?.matriculeFiscal || '0513287HPM000';
    const donneesQR = `Facture|${facture.numero}|${dateEmission}|${totalTTC.toFixed(3)}|${facture.montantTVA || 16.260}|${matriculeClient}|${facture._id}`;
    const qrBuffer = await QRCode.toBuffer(donneesQR, { type: 'png', width: 300, margin: 2, errorCorrectionLevel: 'H' });

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="qrcode-${facture.numero}.png"`);
    res.send(qrBuffer);
  } catch (erreur) {
    res.status(500).json({ error: "Erreur lors de la génération du QR code" });
  }
});

// Générer PDF
router.get("/factures/:id/pdf", verifyToken, async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id).populate("clientId");
    if (!facture) return res.status(404).json({ error: "Facture non trouvée" });

    const pdfBuffer = await genererPDFFacture(facture);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="facture-${facture.numero}.pdf"`);
    res.send(pdfBuffer);
  } catch (erreur) {
    res.status(500).json({ error: "Erreur lors de la génération du PDF", details: erreur.message });
  }
});

// Envoyer par email
router.post("/factures/:id/email", verifyToken, async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id).populate("clientId");
    if (!facture) return res.status(404).json({ error: "Facture non trouvée" });

    let { to, subject, message } = req.body;

    if (!to && facture.clientId?.email) {
      to = facture.clientId.email;
    }

    if (!to) {
      return res.status(400).json({ error: "L'adresse email du destinataire est requise" });
    }

    const pdfBuffer = await genererPDFFacture(facture);

    const transporteur = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER || process.env.SMTP_USER,
        pass: process.env.EMAIL_PASSWORD || process.env.SMTP_PASS
      }
    });

    const optionsEmail = {
      from: `"TUNISIE TRADENET" <${process.env.EMAIL_USER || process.env.SMTP_USER}>`,
      to: to,
      subject: subject || `Facture ${facture.numero}`,
      text: message || `Bonjour,\n\nVeuillez trouver ci-joint la facture ${facture.numero}.\n\nCordialement,\nTUNISIE TRADENET`,
      attachments: [{
        filename: `facture-${facture.numero}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }]
    };

    await transporteur.sendMail(optionsEmail);
    res.status(200).json({ message: "Email envoyé avec succès" });
  } catch (erreur) {
    console.error('Erreur envoi email:', erreur);
    res.status(500).json({ error: "Erreur lors de l'envoi de l'email", details: erreur.message });
  }
});

// Imprimer
router.get("/factures/:id/print", verifyToken, async (req, res) => {
  try {
    const facture = await Facture.findById(req.params.id).populate("clientId");
    if (!facture) return res.status(404).json({ error: "Facture non trouvée" });

    const pdfBuffer = await genererPDFFacture(facture);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="facture-${facture.numero}.pdf"`);
    res.send(pdfBuffer);
  } catch (erreur) {
    res.status(500).json({ error: "Erreur lors de la préparation de l'impression" });
  }
});

module.exports = { router, genererNumeroFacture };