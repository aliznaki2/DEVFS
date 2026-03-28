/**
 * routes/auth.js — Routes d'authentification
 * 
 * Définit les endpoints publics (sans authentification requise) pour :
 *  - POST /api/auth/register — Inscription d'un nouvel utilisateur
 *  - POST /api/auth/login    — Connexion d'un utilisateur existant
 * 
 * Les fonctions de traitement sont dans authController.js
 */
const express = require('express');
const r = express.Router(); // Création du routeur Express
const { register, login } = require('../controllers/authController'); // Import des contrôleurs

// Route d'inscription — crée un nouveau compte utilisateur
r.post('/register', register);

// Route de connexion — retourne un token JWT si les identifiants sont valides
r.post('/login',    login);

module.exports = r; // Export du routeur pour montage dans server.js
