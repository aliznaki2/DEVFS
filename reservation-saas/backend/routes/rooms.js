/**
 * routes/rooms.js — Routes de gestion des salles de réunion
 * 
 * Endpoints :
 *  - GET    /api/rooms       — Lister toutes les salles (tout utilisateur connecté)
 *  - POST   /api/rooms       — Créer une salle (admin uniquement)
 *  - DELETE /api/rooms/:id   — Supprimer une salle (admin uniquement)
 * 
 * Les routes POST et DELETE utilisent deux middlewares enchaînés :
 *  1. protect → vérifie le token JWT
 *  2. admin   → vérifie que l'utilisateur a le rôle 'admin'
 */
const express = require('express');
const r = express.Router(); // Création du routeur Express
const { protect, admin } = require('../middleware/auth');         // Middlewares d'authentification et d'autorisation
const { list, create, remove } = require('../controllers/roomController'); // Contrôleurs

// Lister toutes les salles — accessible à tout utilisateur connecté
r.get('/',       protect,        list);

// Créer une nouvelle salle — réservé aux administrateurs
r.post('/',      protect, admin, create);

// Supprimer une salle — réservé aux administrateurs
r.delete('/:id', protect, admin, remove);

module.exports = r; // Export du routeur pour montage dans server.js
