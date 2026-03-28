/**
 * routes/reservations.js — Routes des réservations
 * 
 * Toutes les routes sont protégées par le middleware 'protect' (JWT requis).
 * Endpoints :
 *  - GET    /api/reservations       — Lister les réservations (admin=toutes, user=les siennes)
 *  - POST   /api/reservations       — Créer une réservation (+ QR code + email)
 *  - DELETE /api/reservations/:id   — Annuler une réservation (propriétaire ou admin)
 *  - GET    /api/reservations/:id/qr — Récupérer le QR code d'une réservation
 */
const express = require('express');
const r = express.Router(); // Création du routeur Express
const { protect } = require('../middleware/auth'); // Middleware d'authentification JWT
const { list, create, remove, getQR } = require('../controllers/reservationController'); // Contrôleurs

// Lister les réservations (admin voit tout, utilisateur voit les siennes)
r.get('/',        protect, list);

// Créer une nouvelle réservation avec génération de QR code et envoi d'emails
r.post('/',       protect, create);

// Annuler (supprimer) une réservation — seul le propriétaire ou un admin peut le faire
r.delete('/:id',  protect, remove);

// Récupérer le QR code (Base64 PNG) d'une réservation spécifique
r.get('/:id/qr',  protect, getQR);

module.exports = r; // Export du routeur pour montage dans server.js
