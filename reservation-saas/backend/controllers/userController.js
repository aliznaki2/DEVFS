/**
 * userController.js — Contrôleur de gestion des utilisateurs
 * 
 * Permet aux administrateurs de :
 *  - Lister tous les utilisateurs
 *  - Modifier le rôle d'un utilisateur (user ↔ admin)
 *  - Supprimer un utilisateur
 * 
 * Toutes ces actions sont protégées par le middleware admin.
 */
const User = require('../models/User'); // Modèle Mongoose pour les utilisateurs

/**
 * GET /api/users — Liste tous les utilisateurs (admin uniquement)
 * Le champ 'password' est exclu de la réponse pour des raisons de sécurité.
 */
exports.list = async (req, res) => {
  // .select('-password') exclut le mot de passe haché de la réponse
  res.json(await User.find().select('-password'));
};

/**
 * PUT /api/users/:id/role — Modifie le rôle d'un utilisateur (admin uniquement)
 * 
 * Corps de la requête attendu : { role: 'user' | 'admin' }
 * Permet de promouvoir un utilisateur en admin ou de rétrograder un admin en utilisateur.
 */
exports.setRole = async (req, res) => {
  try {
    // Recherche et mise à jour en une seule opération
    // { new: true } retourne le document mis à jour (et non l'ancien)
    const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user); // Retourne l'utilisateur avec son nouveau rôle
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

/**
 * DELETE /api/users/:id — Supprime un utilisateur (admin uniquement)
 * 
 * Supprime définitivement l'utilisateur de la base de données.
 * Note : les réservations de cet utilisateur ne sont PAS supprimées automatiquement.
 */
exports.remove = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
