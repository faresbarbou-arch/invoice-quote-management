const express = require('express');
const router = express.Router();
const Template = require('../models/TemplateModel');

router.get('/templates', async (req, res) => {
    try {
        const type = req.query.type;
        let templates;

        if (type) {
            templates = await Template.find({ type });
        } else {
            templates = await Template.find();
        }

        res.status(200).json(templates);
    } catch (error) {
        console.error('Error fetching templates:', error.message);
        res.status(500).json({ error: 'Erreur lors de la récupération des templates' });
    }
});

router.get('/templates/:id', async (req, res) => {
    try {
        const id = req.params.id;
        console.log('Getting template with ID:', id);

        let template = null;

        const isValidMongoId = id.match(/^[0-9a-fA-F]{24}$/);

        if (isValidMongoId) {
            template = await Template.findById(id);
        } else {
            console.log('ID is not a valid MongoDB ID, trying to find by other means');

            if (!isNaN(Number(id))) {
                return res.status(400).json({ error: 'ID de template invalide' });
            } else {
                return res.status(400).json({ error: 'ID de template invalide' });
            }
        }

        if (!template) {
            console.log('Template not found with ID:', id);
            return res.status(404).json({ error: 'Template non trouvé' });
        }

        console.log('Template found:', template);
        res.status(200).json(template);
    } catch (error) {
        console.error('Error fetching template:', error.message);
        res.status(500).json({ error: 'Erreur lors de la récupération du template' });
    }
});

router.post('/templates', async (req, res) => {
    try {
        console.log('Creating template with data:', req.body);
        const newTemplate = new Template(req.body);
        await newTemplate.save();
        res.status(201).json(newTemplate);
    } catch (error) {
        console.error('Error creating template:', error);
        res.status(500).json({
            error: 'Erreur lors de la création du template',
            details: error.message,
            stack: process.env.NODE_ENV !== 'production' ? error.stack : undefined
        });
    }
});

router.put('/templates/:id', async (req, res) => {
    try {
        console.log('Updating template with data:', req.body);
        console.log('Template ID:', req.params.id);

        let template = null;
        const id = req.params.id;

        const isValidMongoId = id.match(/^[0-9a-fA-F]{24}$/);

        if (isValidMongoId) {
            template = await Template.findByIdAndUpdate(
                id,
                req.body,
                { new: true, runValidators: true }
            );
        } else {
            console.log('ID is not a valid MongoDB ID, trying to find by other means');

            if (!isNaN(Number(id))) {
                console.log('Creating new template with provided data');
                const newTemplate = new Template(req.body);
                template = await newTemplate.save();
            } else {
                return res.status(400).json({ error: 'ID de template invalide' });
            }
        }

        if (!template) {
            console.log('Template not found with ID:', id);
            return res.status(404).json({ error: 'Template non trouvé' });
        }

        console.log('Template updated successfully:', template);
        res.status(200).json(template);
    } catch (error) {
        console.error('Error updating template:', error);
        res.status(500).json({
            error: 'Erreur lors de la mise à jour du template',
            details: error.message,
            stack: process.env.NODE_ENV !== 'production' ? error.stack : undefined
        });
    }
});

router.delete('/templates/:id', async (req, res) => {
    try {
        const template = await Template.findByIdAndDelete(req.params.id);
        if (!template) return res.status(404).json({ error: 'Template non trouvé' });
        res.status(204).send();
    } catch (error) {
        console.error('Error deleting template:', error.message);
        res.status(500).json({ error: 'Erreur lors de la suppression du template' });
    }
});

router.post('/templates/:id/set-default', async (req, res) => {
    try {
        const template = await Template.findById(req.params.id);
        if (!template) return res.status(404).json({ error: 'Template non trouvé' });

        const { type } = template;

        await Template.updateMany(
            { type, _id: { $ne: template._id }, isDefault: true },
            { $set: { isDefault: false } }
        );

        template.isDefault = true;
        await template.save();

        res.status(200).json({ message: 'Template défini comme défaut avec succès' });
    } catch (error) {
        console.error('Error setting default template:', error.message);
        res.status(500).json({ error: 'Erreur lors de la définition du template par défaut' });
    }
});

module.exports = router;