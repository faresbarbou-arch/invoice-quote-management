# Scripts de Génération de Données de Test

Ce dossier contient les scripts pour générer un jeu de données complet et cohérent pour l'application de gestion de factures et devis.

## 📋 Contenu des Scripts

### 1. `generateTestData.js`
Génère les données de base :
- **2 Entreprises** avec informations complètes
- **2 Abonnements** (Premium et Business)
- **8 Utilisateurs** (2 responsables + 6 vendeurs)
- **20 Produits** variés avec prix, stocks, catégories
- **30 Clients** (15 entreprises + 15 particuliers)
- **8 Livreurs** avec zones de livraison

### 2. `generateDevisFactures.js`
Génère les documents commerciaux :
- **15 Devis** avec différents statuts (brouillon, en attente, accepté, rejeté)
- **20 Factures** avec statuts variés (payée, en attente, en retard, annulée)
- Relations cohérentes entre devis et factures

### 3. `generateAllData.js`
Script principal qui exécute tout dans le bon ordre.

## 🚀 Utilisation

### Prérequis
1. MongoDB en cours d'exécution
2. Variables d'environnement configurées (`.env`)
3. Dépendances installées (`npm install`)

### Exécution Complète
```bash
# Depuis le dossier Back-end
node scripts/generateAllData.js
```

### Exécution Séparée
```bash
# Données de base uniquement
node scripts/generateTestData.js

# Devis et factures uniquement (nécessite les données de base)
node scripts/generateDevisFactures.js
```

## 📊 Données Générées

### Entreprises
1. **TechSolutions SARL** (Paris) - Abonnement Premium
2. **Innovation Digital SAS** (Lyon) - Abonnement Business

### Comptes Utilisateurs
| Nom | Email | Rôle | Entreprise |
|-----|-------|------|------------|
| Martin Dubois | martin.dubois@techsolutions.fr | RESPONSABLE | TechSolutions |
| Sophie Laurent | sophie.laurent@innovation-digital.fr | RESPONSABLE | Innovation Digital |
| Pierre Moreau | pierre.moreau@techsolutions.fr | VENDEUR | TechSolutions |
| Julie Bernard | julie.bernard@techsolutions.fr | VENDEUR | TechSolutions |
| Thomas Petit | thomas.petit@techsolutions.fr | VENDEUR | TechSolutions |
| Marie Rousseau | marie.rousseau@innovation-digital.fr | VENDEUR | Innovation Digital |
| Antoine Leroy | antoine.leroy@innovation-digital.fr | VENDEUR | Innovation Digital |
| Camille Girard | camille.girard@innovation-digital.fr | VENDEUR | Innovation Digital |

**Mot de passe pour tous les comptes :** `password123`

### Produits (Exemples)
- **Informatique :** MacBook Pro, iPhone 15 Pro, Écran Dell 4K
- **Mobilier :** Bureau ergonomique, Chaise Herman Miller
- **Audio/Vidéo :** Casque Sony, Caméra Canon, Projecteur Epson
- **Réseau :** Serveur Dell, Switch Cisco, Onduleur APC
- **Logiciels :** Licences Microsoft Office 365

### Clients Entreprises (Exemples)
- Carrefour France, Orange Business Services
- Renault Group, BNP Paribas, Airbus
- Société Générale, Thales Group
- L'Oréal Paris, Schneider Electric
- Capgemini, Danone, EDF, Michelin

### Clients Particuliers (Exemples)
- Jean Dupont, Marie Lefevre, Pierre Martin
- Sophie Durand, Antoine Moreau, Camille Rousseau
- Thomas Bernard, Julie Petit, Nicolas Leroy
- Émilie Girard, Maxime Roux, Laura Blanc
- Alexandre Noir, Céline Vert, Julien Rouge

### Livreurs
8 livreurs avec différents véhicules (vélo, scooter, camionnette, moto) et zones de livraison spécifiques.

## 🔄 Relations entre les Données

### Cohérence des Relations
- **Clients ↔ Vendeurs :** Chaque client est assigné à un vendeur
- **Devis ↔ Clients :** Chaque devis est lié à un client et son vendeur
- **Factures ↔ Devis :** ~60% des factures proviennent de devis acceptés
- **Produits ↔ Lignes :** Les lignes de devis/factures référencent des produits réels
- **Entreprises ↔ Utilisateurs :** Chaque utilisateur appartient à une entreprise
- **Abonnements ↔ Entreprises :** Chaque entreprise a un abonnement actif

### Statuts Réalistes
- **Devis :** Distribution équilibrée entre brouillon, en attente, accepté, rejeté
- **Factures :** Majorité payées, quelques-unes en attente/retard, rares annulées
- **Dates :** Chronologie cohérente (création → acceptation → facturation → paiement)

## 🧹 Nettoyage

Les scripts nettoient automatiquement les collections existantes avant d'insérer les nouvelles données.

**⚠️ Attention :** Cela supprime toutes les données existantes !

## 🐛 Dépannage

### Erreurs Communes
1. **MongoDB non connecté :** Vérifier que MongoDB est démarré
2. **Variables d'environnement :** Vérifier le fichier `.env`
3. **Dépendances manquantes :** Exécuter `npm install`
4. **Modèles non trouvés :** Vérifier les chemins des modèles

### Logs
Les scripts affichent des logs détaillés pour suivre le processus :
- 🚀 Début d'opération
- 🧹 Nettoyage
- 📦 Insertion de données
- ✅ Succès
- ❌ Erreurs

## 📈 Utilisation des Données

Une fois les données générées, vous pouvez :
1. Tester toutes les fonctionnalités de l'application
2. Développer de nouvelles features avec des données réalistes
3. Effectuer des tests de performance
4. Créer des démonstrations client
5. Former de nouveaux utilisateurs

## 🔧 Personnalisation

Pour modifier les données générées :
1. Éditer les tableaux de données dans `generateTestData.js`
2. Ajuster les paramètres de génération (quantités, dates, etc.)
3. Modifier les relations entre les entités
4. Ajouter de nouveaux types de données

Les données sont conçues pour être réalistes et représentatives d'un usage professionnel réel.
