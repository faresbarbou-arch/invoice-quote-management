'use strict';
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

// ── Arabic font setup ──────────────────────────────────────────────────────
const ARABIC_FONT_PATHS = [
  path.join(__dirname, '..', 'fonts', 'Amiri-Regular.ttf'),
  path.join(__dirname, '..', 'fonts', 'NotoSansArabic-Regular.ttf'),
  'C:\\Windows\\Fonts\\tahoma.ttf',
  'C:\\Windows\\Fonts\\arial.ttf',
];
function resolveArabicFont() {
  for (const p of ARABIC_FONT_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

// ── Number to French words ─────────────────────────────────────────────────
const U = ['ZÉRO', 'UN', 'DEUX', 'TROIS', 'QUATRE', 'CINQ', 'SIX', 'SEPT', 'HUIT', 'NEUF',
  'DIX', 'ONZE', 'DOUZE', 'TREIZE', 'QUATORZE', 'QUINZE', 'SEIZE',
  'DIX-SEPT', 'DIX-HUIT', 'DIX-NEUF'];
const D = ['', 'DIX', 'VINGT', 'TRENTE', 'QUARANTE', 'CINQUANTE',
  'SOIXANTE', 'SOIXANTE-DIX', 'QUATRE-VINGT', 'QUATRE-VINGT-DIX'];
function enLettres(n) {
  n = Math.floor(n);
  if (n < 20) return U[n];
  if (n < 100) {
    const u = n % 10, d = Math.floor(n / 10);
    if (u === 0) return D[d];
    if (d === 7 || d === 9) return D[d] + '-' + U[u];
    if (d === 8 && u === 1) return 'QUATRE-VINGT-UN';
    if (d === 8) return 'QUATRE-VINGT-' + U[u];
    return D[d] + '-' + U[u];
  }
  if (n < 1000) {
    const c = Math.floor(n / 100), r = n % 100;
    const stem = c === 1 ? 'CENT' : U[c] + ' CENT';
    return r === 0 ? stem : stem + ' ' + enLettres(r);
  }
  if (n < 1000000) {
    const m = Math.floor(n / 1000), r = n % 1000;
    const stem = m === 1 ? 'MILLE' : enLettres(m) + ' MILLE';
    return r === 0 ? stem : stem + ' ' + enLettres(r);
  }
  return String(n);
}

// ── Date formatter ─────────────────────────────────────────────────────────
function fmtDate(d) {
  if (!d) return '00/00/0000';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return '00/00/0000';
  return [dt.getDate(), dt.getMonth() + 1, dt.getFullYear()]
    .map((v, i) => i < 2 ? String(v).padStart(2, '0') : String(v))
    .join('/');
}

// ═══════════════════════════════════════════════════════════════════════════
//  MAIN RENDERER
// ═══════════════════════════════════════════════════════════════════════════
async function renderTTNDocument(data) {
  // data.type     : 'facture' | 'devis'
  // data.numero   : string
  // data.dateEmission, data.periodeDebut, data.periodeFin, data.dateLimitePaiement
  // data.refUnique
  // data.client   : { nom, codeClient, matriculeFiscal, profil, modeConnexion, rangCompte }
  // data.lignes   : [{ code, designation, quantite, tauxTVA, prixUnitaire }]
  // data.logoPath : optional file path string

  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 0, size: 'A4' });
      const bufs = [];
      doc.on('data', b => bufs.push(b));
      doc.on('end', () => resolve(Buffer.concat(bufs)));

      // ── Arabic font ──
      const afPath = resolveArabicFont();
      let hasArabic = false;
      if (afPath) {
        try { doc.registerFont('AR', afPath); hasArabic = true; }
        catch (_) { }
      }
      const ar = (txt, x, y, w = 80, sz = 6.5, align = 'right') => {
        if (hasArabic) {
          doc.font('AR').fontSize(sz).fillColor('#000').text(txt, x, y,
            { width: w, align: align, lineBreak: false, features: ['rtla'], rtl: true });
        }
      };

      // ── Data extraction ──
      const isDevis = data.type === 'devis';
      const docLabel = isDevis ? 'Devis' : 'Facture';
      const numero = data.numero || '0000';
      const dEmission = fmtDate(data.dateEmission);
      const dDebut = fmtDate(data.periodeDebut);
      const dFin = fmtDate(data.periodeFin);
      const dLimite = fmtDate(data.dateLimitePaiement);
      const refUnique = String(data.refUnique || '');
      const client = data.client || {};
      const nomC = client.nom || 'N/A';
      const codeC = client.codeClient || 'N/A';
      const matC = client.matriculeFiscal || 'N/A';
      const modeC = client.modeConnexion || 'SMTP';
      const rangC = client.rangCompte || 'NP';
      const profilC = client.profil || 'Banques';

      // ── Totals ──
      let lignes = data.lignes || [];
      if (!lignes.length) {
        lignes = [
          { code: 'SRV001', designation: 'Prestation de service', quantite: 1, tauxTVA: 12, prixUnitaire: 0 }
        ];
      }
      let totalHT = 0;
      lignes.forEach(l => { totalHT += (parseFloat(l.quantite) || 0) * (parseFloat(l.prixUnitaire) || 0); });
      totalHT = parseFloat(totalHT.toFixed(3));
      const tvaRate = 12;
      const montantTVA = parseFloat((totalHT * tvaRate / 100).toFixed(3));
      const timbre = 0.500;
      const totalTTC = parseFloat((totalHT + montantTVA + timbre).toFixed(3));
      const dinars = Math.floor(totalTTC);
      const millimes = Math.round((totalTTC - dinars) * 1000);

      // ── Layout constants ──
      const PW = 595, PH = 842;
      const SBW = 22;          // sidebar width
      const CX = SBW + 12;     // content left
      const RE = PW - 12;      // content right
      const CW = RE - CX;      // content width
      const lh07 = 0.7;        // line width heavy
      const lh03 = 0.3;        // line width light

      // ── GLOBAL SCALING FOR A4 FIT ──
      // Use scale 1.0 and 0 offset to remove artificial margins and let the 
      // content naturally fill the A4 area as a full-size document.
      const scale = 1.0;
      const dx = 0;
      const dy = 0;
      doc.translate(dx, dy).scale(scale);

      // ── WATERMARK ──
      doc.save().translate(PW / 2, PH / 2).rotate(-45)
        .fillColor('#eeeeee').fontSize(80).font('Helvetica-Bold')
        .text('DUPLICATA', -200, -40, { width: 400, align: 'center' })
        .restore();

      // ── LEFT SIDEBAR ──
      doc.moveTo(SBW, 0).lineTo(SBW, PH).lineWidth(0.5).stroke('#aaaaaa');
      doc.save().rotate(-90, { origin: [SBW / 2, PH / 2] })
        .fillColor('#555').fontSize(5).font('Helvetica')
        .text('SA au capital de 2 500 000 DT   Code TVA 0736202XAM000   RC 31120009',
          -(PH / 2) - 120, SBW / 2 - 3, { width: 620, align: 'center', lineBreak: false })
        .restore();

      // ── HEADER ──
      let Y = 12;

      // Logo box (using the new BenYounes WEB logo as default)
      const defaultLogoPath = path.join(__dirname, 'benyounes_logo.png');
      const activeLogoPath = (data.logoPath && fs.existsSync(data.logoPath)) ? data.logoPath : defaultLogoPath;

      if (fs.existsSync(activeLogoPath)) {
        try { doc.image(activeLogoPath, CX, Y, { width: 80, height: 58 }); } catch (_) { }
      } else {
        // Fallback placeholder rect if logo files are completely missing
        doc.rect(CX, Y, 80, 58).lineWidth(1).stroke('#8c5a5a');
      }

      // Address section
      const LBL_X = CX + 120; // French labels
      const VAL_X = CX + 185; // Values
      const VAL_W = 160;      // Value width
      const AR_W = 60;
      const AR_X = RE - AR_W; // Arabic labels

      let headerY = Y;

      doc.fillColor('#555').fontSize(9).font('Helvetica').text('Adresse :', LBL_X, headerY);
      doc.font('Helvetica').fillColor('#333').fontSize(9)
        .text('Rue du Lac Malaren, Lotissement El Khalij', VAL_X, headerY, { width: VAL_W, align: 'center' });
      ar('العنوان', AR_X, headerY, AR_W, 9, 'right');

      headerY += 10;
      doc.font('Helvetica').fontSize(9)
        .text('Les Berges du Lac, 1053 Tunis, Tunisie', VAL_X, headerY, { width: VAL_W, align: 'center' });

      const rowH = 11;
      headerY += rowH + 2;

      doc.fillColor('#555').font('Helvetica').fontSize(9).text('Téléphone :', LBL_X, headerY);
      doc.fillColor('#333').font('Helvetica').fontSize(9).text('71 86 17 12', VAL_X, headerY, { width: VAL_W, align: 'center' });
      ar('رقم الهاتف', AR_X, headerY, AR_W, 9, 'right');

      headerY += rowH;
      doc.fillColor('#555').font('Helvetica').fontSize(9).text('Télécopie :', LBL_X, headerY);
      doc.fillColor('#333').font('Helvetica').fontSize(9).text('71 86 11 41', VAL_X, headerY, { width: VAL_W, align: 'center' });
      ar('رقم الفاكس', AR_X, headerY, AR_W, 9, 'right');

      headerY += rowH;
      doc.fillColor('#555').font('Helvetica').fontSize(9).text('Site Web :', LBL_X, headerY);
      doc.fillColor('#333').font('Helvetica').fontSize(9).text('www.tradenet.com.tn', VAL_X, headerY, { width: VAL_W, align: 'center' });
      ar('موقع الواب', AR_X, headerY, AR_W, 9, 'right');

      Y += 73;
      doc.moveTo(CX, Y).lineTo(RE, Y).lineWidth(lh07).stroke('#8c5a5a');
      Y += 6;

      // ── INVOICE REFS ──
      doc.fillColor('#000').fontSize(8).font('Helvetica-Bold')
        .text(`${docLabel} N°`, CX, Y);
      doc.font('Helvetica').text(numero, CX + 52, Y);
      ar(isDevis ? 'رقم العرض' : 'رقم الفاتورة', CX + 100, Y, 70);

      doc.font('Helvetica-Bold').text('Période : du', CX + 185, Y);
      doc.font('Helvetica').text(dDebut, CX + 242, Y);
      doc.text('Au', CX + 290, Y);
      doc.text(dFin, CX + 305, Y);
      ar('المدة', CX + 360, Y, 40);

      Y += 14;
      doc.font('Helvetica-Bold').text('Date', CX, Y);
      doc.font('Helvetica').text(dEmission, CX + 30, Y);
      ar('التاريخ', CX + 80, Y, 45);

      doc.font('Helvetica-Bold').text('Référence Unique', CX + 185, Y);
      const refDisplay = refUnique.length > 28 ? refUnique.substring(0, 28) : refUnique;
      doc.font('Helvetica').text(refDisplay, CX + 268, Y);
      ar('المرجع الوحيد', RE - 80, Y, 80);

      Y += 16;
      doc.moveTo(CX, Y).lineTo(RE, Y).lineWidth(0.5).stroke('#ccc');
      Y += 4;

      // ── CLIENT SECTION + QR ──
      const clientTop = Y;
      const QRS = 90; // QR size

      // QR code (left)
      try {
        const qrData = `${docLabel}|${numero}|${dEmission}|${totalTTC.toFixed(3)}|${montantTVA.toFixed(3)}|${matC}|${refUnique}`;
        const qrBuf = await QRCode.toBuffer(qrData, { width: 200, margin: 1, errorCorrectionLevel: 'H' });
        doc.image(qrBuf, CX, clientTop, { width: QRS, height: QRS });
      } catch (_) {
        doc.rect(CX, clientTop, QRS, QRS).lineWidth(0.5).stroke('#aaa');
      }

      // Middle Box (Client Address)
      const midX = CX + QRS + 10;
      const midW = 200;
      doc.roundedRect(midX, clientTop, midW, QRS, 5).lineWidth(lh07).stroke('#8c5a5a');
      doc.fillColor('#000').fontSize(9).font('Helvetica-Bold')
        .text(nomC, midX + 10, clientTop + 10, { width: midW - 20 });

      // We don't have the exact address, but we leave a placeholder like the blacked out lines
      doc.fillColor('#000').fontSize(10).font('Helvetica-Bold')
        .text('TUNIS', midX + 10, clientTop + QRS - 15, { width: midW - 20, align: 'center' });

      // Right Box (Client Account Info)
      const rightX = midX + midW + 10;
      const rightW = RE - rightX;
      doc.roundedRect(rightX, clientTop, rightW, QRS, 5).lineWidth(lh07).stroke('#8c5a5a');

      const CIX = rightX + 8;
      const CLLW = 85;
      const CARW = 60; // Arabic width
      let CY = clientTop + 6;
      const CLH = 12;
      [
        ['Nom Compte :', nomC, 'اسم الحساب :'],
        ['Mode de connexion :', modeC, 'طريقة الاتصال :'],
        ['Rang du compte :', rangC, 'رتبة الحساب :'],
        ['Profil :', profilC, 'الملف الشخصي :'],
        ['Code Client :', codeC, 'رمز العميل :'],
        ['Matricule Fiscal :', matC, 'المعرف الجبائي :'],
        [isDevis ? 'Date de Validité :' : 'Date Limite de paiement :', dLimite, isDevis ? 'تاريخ الصلوحية :' : 'تاريخ استحقاق الدفع :'],
      ].forEach(([lbl, val, lblAr]) => {
        doc.fontSize(6.5).font('Helvetica').fillColor('#555555')
          .text(lbl, CIX, CY, { width: CLLW, lineBreak: false });

        doc.font('Helvetica-Bold').fillColor('#000000')
          .text(val, CIX + 70, CY, { width: rightW - 130, lineBreak: false });

        ar(lblAr, rightX + rightW - CARW - 5, CY, CARW, 6.5);

        CY += CLH;
      });

      Y = clientTop + QRS + 8;
      doc.fillColor('#666').fontSize(6.5).font('Helvetica')
        .text(`Copie de la ${docLabel.toLowerCase()} électronique enregistrée chez TTN sous la référence :          ${refUnique}`,
          CX, Y, { width: CW, align: 'center' });
      Y += 12;

      // ── ITEMS TABLE ──
      const TT = Y;
      const HH = 17, RH = 15;
      const c1 = CX, w1 = 52;
      const c2 = c1 + w1, w2 = 165;
      const c3 = c2 + w2, w3 = 55;
      const c4 = c3 + w3, w4 = 45;
      const c5 = c4 + w4, w5 = 75;
      const c6 = c5 + w5;
      const w6 = RE - c6;
      const COLS = [c2, c3, c4, c5, c6];

      // Header
      doc.rect(CX, TT, RE - CX, HH).fillColor('#d9d9d9').fill();
      doc.rect(CX, TT, RE - CX, HH).lineWidth(lh07).stroke('#000');
      doc.fillColor('#000').fontSize(7).font('Helvetica-Bold')
        .text('Code', c1 + 3, TT + 5, { width: w1 - 5 })
        .text('Désignation', c2 + 3, TT + 5, { width: w2 - 5, align: 'center' })
        .text('Quantité', c3 + 3, TT + 5, { width: w3 - 5, align: 'center' })
        .text('T.V.A. %', c4 + 3, TT + 5, { width: w4 - 5, align: 'center' })
        .text('P.U.H.T.V.A.', c5 + 3, TT + 5, { width: w5 - 5, align: 'center' })
        .text('Total H.T.V.A.', c6 + 3, TT + 5, { width: w6 - 5, align: 'right' });
      COLS.forEach(x => doc.moveTo(x, TT).lineTo(x, TT + HH).lineWidth(0.5).stroke('#000'));

      let curY = TT + HH;
      lignes.forEach((l, i) => {
        const tot = (parseFloat(l.quantite) || 0) * (parseFloat(l.prixUnitaire) || 0);
        if (i % 2 === 0) doc.rect(CX, curY, RE - CX, RH).fillColor('#f5f5f5').fill();
        doc.fillColor('#000').fontSize(7).font('Helvetica')
          .text(l.code || '', c1 + 3, curY + 4, { width: w1 - 5, lineBreak: false })
          .text((l.designation || '').substring(0, 28), c2 + 3, curY + 4, { width: w2 - 5, align: 'center', lineBreak: false })
          .text(parseFloat(l.quantite).toFixed(1), c3 + 3, curY + 4, { width: w3 - 5, align: 'center', lineBreak: false })
          .text(String(l.tauxTVA || 12), c4 + 3, curY + 4, { width: w4 - 5, align: 'center', lineBreak: false })
          .text(parseFloat(l.prixUnitaire).toFixed(3), c5 + 3, curY + 4, { width: w5 - 5, align: 'right', lineBreak: false });
        doc.font('Helvetica-Bold')
          .text(tot.toFixed(3), c6 + 3, curY + 4, { width: w6 - 5, align: 'right', lineBreak: false });
        curY += RH;
      });
      // Extend table height to match the official full-page A4 size layout
      const TABLE_BOTTOM = 560;
      const finalTableY = Math.max(curY, TABLE_BOTTOM);

      doc.rect(CX, TT, RE - CX, finalTableY - TT).lineWidth(lh07).stroke('#000');
      COLS.forEach(x => doc.moveTo(x, TT).lineTo(x, finalTableY).lineWidth(lh03).stroke('#aaa'));

      Y = finalTableY + 18;

      // ── TOTALS ──
      // Left: TVA mini-table
      const tvW = 195, tvH = 45;
      doc.rect(CX, Y, tvW, tvH).lineWidth(lh07).stroke('#000');
      doc.rect(CX, Y, tvW, 15).fillColor('#eeeeee').fill();
      doc.rect(CX, Y, tvW, 15).lineWidth(0.5).stroke('#000');
      doc.fillColor('#000').fontSize(7).font('Helvetica-Bold')
        .text('Taux (%)', CX + 5, Y + 4, { width: 58 })
        .text('Base', CX + 68, Y + 4, { width: 60, align: 'center' })
        .text('Montant TVA', CX + 128, Y + 4, { width: 62, align: 'right' });
      doc.font('Helvetica-Bold').fontSize(8)
        .text(`${tvaRate}.0`, CX + 5, Y + 19, { width: 58 })
        .text(totalHT.toFixed(3), CX + 68, Y + 19, { width: 60, align: 'center' })
        .text(montantTVA.toFixed(3), CX + 128, Y + 19, { width: 62, align: 'right' });
      doc.moveTo(CX, Y + 30).lineTo(CX + tvW, Y + 30).lineWidth(lh03).stroke('#aaa');
      doc.font('Helvetica').fontSize(7)
        .text('Total', CX + 5, Y + 33, { width: 58 });
      doc.font('Helvetica-Bold').fontSize(8)
        .text(totalHT.toFixed(3), CX + 68, Y + 33, { width: 60, align: 'center' })
        .text(montantTVA.toFixed(3), CX + 128, Y + 33, { width: 62, align: 'right' });
      [CX + 63, CX + 123].forEach(x =>
        doc.moveTo(x, Y).lineTo(x, Y + tvH).lineWidth(lh03).stroke('#aaa'));

      // Right: recap table
      const RX = CX + tvW + 18;
      const RW = RE - RX;
      let ry = Y;
      [
        ['Total H.T.V.A.', totalHT.toFixed(3), false],
        ['Montant TVA', montantTVA.toFixed(3), false],
        ['Droit de Timbre', timbre.toFixed(3), false],
        ['Montant T.T.C', totalTTC.toFixed(3), true],
      ].forEach(([lbl, val, bold]) => {
        doc.rect(RX, ry, RW, 15).lineWidth(lh07).stroke('#000');
        doc.fillColor('#000').fontSize(bold ? 8 : 7.5).font(bold ? 'Helvetica-Bold' : 'Helvetica')
          .text(lbl, RX + 5, ry + 4, { width: RW - 75, lineBreak: false });
        doc.font('Helvetica-Bold').fontSize(bold ? 8 : 7.5)
          .text(val, RX + RW - 72, ry + 4, { width: 67, align: 'right', lineBreak: false });
        ry += 15;
      });
      doc.moveTo(RX + RW - 77, Y).lineTo(RX + RW - 77, ry).lineWidth(lh03).stroke('#aaa');

      Y = Math.max(Y + tvH, ry) + 14;

      // ── AMOUNT IN LETTERS ──
      doc.fillColor('#555').fontSize(6.5).font('Helvetica')
        .text('Arrête la présente facture, sauf erreur ou omission de notre part, à la somme de :',
          CX, Y, { width: CW });
      Y += 10;
      const lettres = `${enLettres(dinars)} DINARS ET ${enLettres(millimes)} MILLIMES`;
      doc.rect(CX, Y, CW, 22).lineWidth(lh07).stroke('#000');
      doc.fillColor('#000').fontSize(8).font('Helvetica-Bold')
        .text(lettres, CX + 8, Y + 7, { width: CW - 16 });
      Y += 30;

      doc.fillColor('#444').fontSize(6.5).font('Helvetica')
        .text('A Régler exclusivement au niveau des bureaux postaux sur présentation de la facture.',
          CX, Y, { width: CW });
      Y += 16;

      // ── TWO CCP COUPONS ──
      const coupW = CW / 2;
      const coupH = 88;

      // Top line of the CCP section
      doc.moveTo(CX, Y).lineTo(RE, Y).lineWidth(lh07).stroke('#000');
      // Middle divider
      doc.moveTo(CX + coupW, Y).lineTo(CX + coupW, Y + coupH).lineWidth(lh07).stroke('#000');

      const drawCoupon = (ox, titleFr, titleAr, isRight) => {
        const innerW = coupW - 10;
        const startX = ox + 5;

        // Titles
        doc.fillColor('#555').fontSize(7).font('Helvetica')
          .text(titleFr, startX, Y + 6, { width: innerW / 2, align: 'left', lineBreak: false });
        ar(titleAr, startX + innerW / 2, Y + 6, innerW / 2 - 25, 7, 'right');

        // TTN Logo placeholder (since we don't have the red swoop, draw a tiny gray rect as placeholder or use logoPath if available)
        if (data.logoPath && fs.existsSync(data.logoPath)) {
          try { doc.image(data.logoPath, startX + innerW - 20, Y + 4, { width: 20, height: 12 }); } catch (_) { }
        } else {
          doc.rect(startX + innerW - 20, Y + 4, 20, 12).lineWidth(0.5).stroke('#8c5a5a');
        }

        // Poste
        const pY = Y + 20;
        doc.fillColor('#555').fontSize(6).font('Helvetica')
          .text('Poste', startX, pY, { lineBreak: false });
        ar('البريد', startX + innerW - 60, pY, 60, 6);

        // N° d'émission section
        const eY = Y + 32;
        // Drawing the 3 vertical ticks
        const tickX = startX + 15;
        const tickY = eY;
        doc.moveTo(tickX, tickY).lineTo(tickX, tickY + 8).lineWidth(lh07).stroke('#4a1c1c');
        doc.moveTo(tickX + 10, tickY).lineTo(tickX + 10, tickY + 8).lineWidth(lh07).stroke('#4a1c1c');
        doc.moveTo(tickX + 20, tickY).lineTo(tickX + 20, tickY + 8).lineWidth(lh07).stroke('#4a1c1c');
        doc.moveTo(tickX, tickY + 8).lineTo(tickX + 20, tickY + 8).lineWidth(lh07).stroke('#4a1c1c');

        doc.fontSize(6).font('Helvetica').fillColor('#555')
          .text("N° d'émission", startX + 10, eY + 12, { lineBreak: false });
        ar('رقم الإصدار', startX + 5, eY - 6, 40, 6, 'center');

        // Horizontal line separator
        const hY = Y + 50;
        doc.moveTo(ox + 2, hY).lineTo(ox + coupW - 2, hY).lineWidth(0.5).stroke('#000');

        // Column headers
        const colY = hY + 4;
        const wC1 = 25, wC2 = 60, wC3 = 100, wC4 = 25;
        const gap = 4;
        const c1X = startX;
        const c2X = c1X + wC1 + gap;
        const c3X = c2X + wC2 + gap;
        const c4X = c3X + wC3 + gap;

        // Labels
        doc.fillColor('#555').fontSize(5).font('Helvetica')
          .text('Code org', c1X, colY + 5, { width: wC1, align: 'center' })
          .text('Montant', c2X, colY + 5, { width: wC2, align: 'center' })
          .text('Référence', c3X, colY + 5, { width: wC3, align: 'center' })
          .text('Cles', c4X, colY + 5, { width: wC4, align: 'center' });

        ar('ر.م.', c1X, colY, wC1, 5, 'center');
        ar('المبلغ', c2X, colY, wC2, 5, 'center');
        ar('المرجع', c3X, colY, wC3, 5, 'center');
        ar('المفاتيح', c4X, colY, wC4, 5, 'center');

        // Value boxes
        const vY = colY + 12;
        const boxH = 12;
        doc.lineWidth(lh07).stroke('#4a1c1c');

        doc.rect(c1X, vY, wC1, boxH).fillAndStroke('#e0e0e0', '#4a1c1c');
        doc.rect(c2X, vY, wC2, boxH).fillAndStroke('#d0d0d0', '#4a1c1c');
        doc.rect(c3X, vY, wC3, boxH).fillAndStroke('#d0d0d0', '#4a1c1c');
        doc.rect(c4X, vY, wC4, boxH).fillAndStroke('#e0e0e0', '#4a1c1c');

        // Values
        doc.fillColor('#000').fontSize(6.5).font('Helvetica-Bold')
          .text('0760', c1X, vY + 3, { width: wC1, align: 'center' })
          .text(totalTTC.toFixed(3), c2X, vY + 3, { width: wC2, align: 'center' })
          .text('0000501541100013', c3X, vY + 3, { width: wC3, align: 'center' })
          .text('4M', c4X, vY + 3, { width: wC4, align: 'center' });
      };

      drawCoupon(CX, 'Coupon de Versement CCP', 'جذر بطاقة إيداع بحساب جاري', false);
      drawCoupon(CX + coupW, 'Bulletin de Versement CCP', 'بطاقة إيداع بحساب جاري', true);

      // ── FOOTER ──
      doc.fillColor('#999').fontSize(6).font('Helvetica')
        .text('TUNISIE TRADENET - www.tradenet.com.tn', CX, 828, { width: CW, align: 'center' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { renderTTNDocument };
