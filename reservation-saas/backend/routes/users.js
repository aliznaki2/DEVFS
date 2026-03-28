/**
 * routes/users.js — Routes de gestion des utilisateurs (admin uniquement)
 * 
 * Toutes les routes de ce fichier sont protégées par :
 *  1. protect → vérifie le token JWT (authentification)
 *  2. admin   → vérifie le rôle administrateur (autorisation)
 * 
 * Le middleware r.use(protect, admin) est appliqué globalement à toutes les routes
 * définies dans ce routeur — il n'est donc pas nécessaire de les répéter sur chaque route.
 * 
 * Endpoints :
 *  - GET    /api/users           — Lister tous les utilisateurs
 *  - PUT    /api/users/:id/role  — Modifier le rôle d'un utilisateur (user ↔ admin)
 *  - DELETE /api/users/:id       — Supprimer un utilisateur
 */
const express = require('express');
const r = express.Router(); // Création du routeur Express
const { protect, admin } = require('../middleware/auth');             // Middlewares d'authentification et d'autorisation
const { list, setRole, remove } = require('../controllers/userController'); // Contrôleurs

// Application globale des middlewares : toute la gestion des utilisateurs est réservée aux admins
r.use(protect, admin);

// Lister tous les utilisateurs (sans les mots de passe)
r.get('/', list);

// Modifier le rôle d'un utilisateur (promouvoir en admin ou rétrograder en user)
r.put('/:id/role', setRole);

// Supprimer définitivement un utilisateur
r.delete('/:id', remove);

module.exports = r; // Export du routeur pour montage dans server.js
