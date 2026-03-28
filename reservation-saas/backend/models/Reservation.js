/**
 * Reservation.js — Modèle Mongoose pour les réservations de salles
 * 
 * Représente une réservation de salle de réunion dans la base MongoDB.
 * Chaque réservation est liée à un utilisateur (qui l'a créée) et à une salle.
 * 
 * Relations :
 *  - user → référence vers la collection 'User' (l'organisateur)
 *  - room → référence vers la collection 'Room' (la salle réservée)
 * 
 * L'option { timestamps: true } ajoute automatiquement les champs
 * createdAt et updatedAt à chaque document.
 */
const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({
  // ── Références (clés étrangères) ──────────────────────────────
  user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User',  required: true }, // L'utilisateur qui a créé la réservation
  room:        { type: mongoose.Schema.Types.ObjectId, ref: 'Room',  required: true }, // La salle réservée

  // ── Horaires ──────────────────────────────────────────────────
  startTime:   { type: Date, required: true }, // Date et heure de début de la réunion
  endTime:     { type: Date, required: true }, // Date et heure de fin de la réunion

  // ── Détails de la réunion ─────────────────────────────────────
  title:       { type: String, default: 'Meeting', trim: true }, // Titre de la réunion (ex: "Sprint Planning")
  description: { type: String, default: '', trim: true },        // Description / agenda optionnel
  
  // ── Participants ──────────────────────────────────────────────
  // Liste d'adresses email des participants invités à la réunion
  // Chaque email est normalisé en minuscules et nettoyé des espaces
  participants: [{ type: String, trim: true, lowercase: true }],

  // ── QR Code ───────────────────────────────────────────────────
  // Image PNG du QR code encodée en Base64 (format data URL : "data:image/png;base64,...")
  // Contient un résumé JSON de la réunion, scannable par les participants
  // Stocké directement dans le document car la taille reste raisonnable
  qrCode: { type: String, default: '' }
}, { timestamps: true }); // Ajoute automatiquement createdAt et updatedAt

// Export du modèle compilé — la collection s'appellera 'reservations' dans MongoDB
module.exports = mongoose.model('Reservation', reservationSchema);
