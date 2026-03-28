/**
 * Room.js — Modèle Mongoose pour les salles de réunion
 * 
 * Représente une salle de réunion dans la base MongoDB.
 * Chaque salle a un nom unique, une capacité maximale et une description optionnelle.
 * 
 * L'option { timestamps: true } ajoute automatiquement les champs
 * createdAt et updatedAt à chaque document.
 */
const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  // Nom de la salle (ex: "Salle Horizons", "Boardroom A")
  // Doit être unique — deux salles ne peuvent pas avoir le même nom
  name: { type: String, required: true, unique: true, trim: true },

  // Capacité maximale de la salle (nombre de personnes)
  // Valeur par défaut : 4 personnes
  capacity: { type: Number, required: true, default: 4 },

  // Description optionnelle de la salle (ex: "RDC, vidéoprojecteur, tableau blanc")
  description: { type: String, default: '' }
}, { timestamps: true }); // Ajoute automatiquement createdAt et updatedAt

// Export du modèle compilé — la collection s'appellera 'rooms' dans MongoDB
module.exports = mongoose.model('Room', roomSchema);
