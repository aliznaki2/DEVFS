/**
 * roomController.js — Contrôleur des salles de réunion
 * 
 * Gère les opérations CRUD sur les salles :
 *  - Lister toutes les salles (tous les utilisateurs authentifiés)
 *  - Créer une nouvelle salle (admin uniquement)
 *  - Supprimer une salle (admin uniquement)
 */
const Room = require('../models/Room'); // Modèle Mongoose pour les salles

/**
 * GET /api/rooms — Liste toutes les salles de réunion
 * Tous les utilisateurs connectés peuvent consulter la liste des salles.
 */
exports.list = async (req, res) => {
  res.json(await Room.find()); // Retourne toutes les salles sans filtre
};

/**
 * POST /api/rooms — Crée une nouvelle salle (admin uniquement)
 * 
 * Corps de la requête attendu : { name, capacity, description? }
 * Le middleware admin vérifie les droits avant d'atteindre cette fonction.
 */
exports.create = async (req, res) => {
  try {
    // Crée la salle en base de données avec les données du body
    const room = await Room.create(req.body);
    res.status(201).json(room); // 201 = Created
  } catch (err) {
    // Erreur 400 : données invalides (ex: nom dupliqué, champ manquant)
    res.status(400).json({ message: err.message });
  }
};

/**
 * DELETE /api/rooms/:id — Supprime une salle (admin uniquement)
 * 
 * L'ID de la salle à supprimer est passé dans le paramètre d'URL :id
 * Note : les réservations associées ne sont PAS supprimées automatiquement
 */
exports.remove = async (req, res) => {
  try {
    // Recherche et suppression en une seule opération
    await Room.findByIdAndDelete(req.params.id);
    res.json({ message: 'Room deleted' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
