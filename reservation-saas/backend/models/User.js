/**
 * User.js — Modèle Mongoose pour les utilisateurs
 * 
 * Représente un utilisateur de l'application dans la base MongoDB.
 * Stocke l'email, le mot de passe haché et le rôle (user ou admin).
 * 
 * Note : le mot de passe est haché avec bcrypt AVANT d'être stocké
 * (voir authController.js). Ce modèle ne gère pas le hachage lui-même.
 * 
 * L'option { timestamps: true } ajoute automatiquement les champs
 * createdAt et updatedAt à chaque document.
 */
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // Adresse email de l'utilisateur — sert d'identifiant de connexion
  // unique : deux comptes ne peuvent pas avoir le même email
  // lowercase : l'email est automatiquement converti en minuscules
  // trim : supprime les espaces au début et à la fin
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },

  // Mot de passe haché avec bcrypt (jamais stocké en clair)
  password: { type: String, required: true },

  // Rôle de l'utilisateur : 'user' (par défaut) ou 'admin'
  // Les admins ont accès à la gestion des salles, des utilisateurs et de toutes les réservations
  // À l'inscription, si l'email contient "admin", le rôle admin est attribué automatiquement
  role: { type: String, enum: ['user', 'admin'], default: 'user' }
}, { timestamps: true }); // Ajoute automatiquement createdAt et updatedAt

// Export du modèle compilé — la collection s'appellera 'users' dans MongoDB
module.exports = mongoose.model('User', userSchema);
