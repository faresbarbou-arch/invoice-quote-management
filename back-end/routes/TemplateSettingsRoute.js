const express = require('express');
const router = express.Router();
const TemplateSettings = require('../models/TemplateSettingsModel');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Set up multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Create uploads directory if it doesn't exist
        const uploadDir = 'uploads';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, 'logo-' + uniqueSuffix + path.extname(file.originalname));
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 }, // Limit file size to 2MB
    fileFilter: (req, file, cb) => {
        const fileTypes = /jpeg|jpg|png|svg/;
        const extname = fileTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = fileTypes.test(file.mimetype);
        if (extname && mimetype) {
            return cb(null, true);
        }
        cb(new Error('Seuls les fichiers JPEG, PNG et SVG sont autorisés'));
    },
});

// Get template settings
router.get('/template-settings', async (req, res) => {
    try {
        const { type } = req.query;

        // Find the template settings or create default if none exists
        let settings = await TemplateSettings.findOne({ type: type || 'facture' });

        if (!settings) {
            settings = new TemplateSettings({ type: type || 'facture' });
            await settings.save();
        }

        res.status(200).json(settings);
    } catch (error) {
        console.error('Error fetching template settings:', error.message);
        res.status(500).json({ error: 'Erreur lors de la récupération des paramètres de template' });
    }
});

// Update template settings
router.post('/template-settings', upload.single('logo'), async (req, res) => {
    try {
        const { color, type } = req.body;

        // Find existing settings or create new ones
        let settings = await TemplateSettings.findOne({ type: type || 'facture' });
        if (!settings) {
            settings = new TemplateSettings({ type: type || 'facture' });
        }

        // Update color if provided
        if (color) {
            settings.color = color;
        }

        // Update type if provided
        if (type) {
            settings.type = type;
        }

        // Update logo if provided
        if (req.file) {
            // If there was a previous logo, delete it
            if (settings.logo && settings.logo.startsWith('/uploads/')) {
                const oldLogoPath = path.join(__dirname, '..', settings.logo.substring(1));
                if (fs.existsSync(oldLogoPath)) {
                    fs.unlinkSync(oldLogoPath);
                }
            }

            // Set new logo path
            settings.logo = `/uploads/${req.file.filename}`;
        }

        await settings.save();
        res.status(200).json(settings);
    } catch (error) {
        console.error('Error updating template settings:', error.message);
        res.status(500).json({ error: 'Erreur lors de la mise à jour des paramètres de template' });
    }
});

module.exports = router;
