/**
 * server.js — Point d'entrée principal du backend
 * 
 * Ce fichier configure et démarre le serveur Express :
 *  1. Charge les variables d'environnement depuis le fichier .env
 *  2. Initialise les middlewares globaux (CORS, parsing JSON)
 *  3. Monte les routes de l'API (auth, rooms, reservations, users)
 *  4. Se connecte à MongoDB puis lance le serveur HTTP
 */
require('dotenv').config(); // Charge les variables d'environnement (.env) dans process.env
const express = require('express');  // Framework web pour Node.js
const cors    = require('cors');     // Middleware pour autoriser les requêtes cross-origin (frontend → backend)
const mongoose = require('mongoose'); // ODM (Object Document Mapper) pour MongoDB

// Création de l'application Express
const app = express();

// ── Middlewares globaux ─────────────────────────────────────────────────────
app.use(cors());           // Autorise toutes les origines (à restreindre en production)
app.use(express.json());   // Parse automatiquement le body JSON des requêtes entrantes

// ── Montage des routes de l'API ─────────────────────────────────────────────
// Chaque fichier de route gère un domaine fonctionnel spécifique
app.use('/api/auth',         require('./routes/auth'));         // Inscription et connexion
app.use('/api/rooms',        require('./routes/rooms'));        // CRUD des salles de réunion
app.use('/api/reservations', require('./routes/reservations')); // CRUD des réservations
app.use('/api/users',        require('./routes/users'));        // Gestion des utilisateurs (admin)

// Point de contrôle de santé — utilisé par Docker pour vérifier que le serveur fonctionne
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// ── Connexion à la base de données et démarrage du serveur ──────────────────
// URI de connexion MongoDB : utilise la variable d'environnement ou localhost par défaut
const URI  = process.env.MONGO_URI  || 'mongodb://localhost:27017/saas_db';
// Port d'écoute du serveur : utilise la variable d'environnement ou 5000 par défaut
const PORT = process.env.PORT || 5000;

// Connexion à MongoDB, puis démarrage du serveur sur toutes les interfaces (0.0.0.0)
mongoose.connect(URI)
  .then(() => app.listen(PORT, '0.0.0.0', () => console.log(`API running on :${PORT}`)))
  .catch(err => { console.error(err); process.exit(1); }); // Arrêt du processus en cas d'échec de connexion
