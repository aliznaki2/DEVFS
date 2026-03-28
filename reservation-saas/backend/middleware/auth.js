/**
 * auth.js — Middlewares d'authentification et d'autorisation
 * 
 * Deux middlewares sont exportés :
 *  - protect : vérifie le token JWT et attache l'utilisateur à la requête
 *  - admin   : vérifie que l'utilisateur connecté a le rôle 'admin'
 * 
 * Ces middlewares sont utilisés dans les routes pour protéger les endpoints.
 * Exemple d'utilisation dans les routes :
 *   router.get('/rooms', protect, list);           // Tout utilisateur connecté
 *   router.post('/rooms', protect, admin, create); // Admin uniquement
 */
const jwt = require('jsonwebtoken');    // Bibliothèque pour vérifier les JWT
const User = require('../models/User'); // Modèle Mongoose pour récupérer l'utilisateur

// Clé secrète pour vérifier les JWT (doit correspondre à celle utilisée dans authController)
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key';

/**
 * Middleware protect — Authentification par JWT
 * 
 * Vérifie que la requête contient un token JWT valide dans le header Authorization.
 * Format attendu : "Bearer <token>"
 * 
 * Si le token est valide :
 *  - Décode le token pour récupérer l'ID de l'utilisateur
 *  - Charge l'utilisateur depuis MongoDB (sans le mot de passe)
 *  - Attache l'utilisateur à req.user pour les middlewares/contrôleurs suivants
 *  - Appelle next() pour continuer le traitement
 * 
 * Si le token est absent ou invalide : retourne une erreur 401 (Non autorisé)
 */
const protect = async (req, res, next) => {
  // Récupération du header Authorization
  const header = req.headers.authorization;

  // Vérifie la présence et le format du header
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    // Extraction du token (après "Bearer ")
    const token = header.split(' ')[1];

    // Vérification et décodage du token JWT
    const decoded = jwt.verify(token, JWT_SECRET);

    // Chargement de l'utilisateur depuis la base (sans le champ password)
    // L'utilisateur est attaché à la requête pour être accessible dans les contrôleurs
    req.user = await User.findById(decoded.id).select('-password');

    // Passe au middleware/contrôleur suivant
    next();
  } catch {
    // Le token est expiré, mal formé, ou la signature ne correspond pas
    res.status(401).json({ message: 'Token expired or invalid' });
  }
};

/**
 * Middleware admin — Vérification du rôle administrateur
 * 
 * Doit être utilisé APRÈS le middleware protect (qui charge req.user).
 * Vérifie que l'utilisateur connecté a le rôle 'admin'.
 * 
 * Si l'utilisateur est admin : appelle next() pour continuer
 * Sinon : retourne une erreur 403 (Accès interdit)
 */
const admin = (req, res, next) => {
  if (req.user?.role === 'admin') return next();
  res.status(403).json({ message: 'Admin access required' });
};

// Export des deux middlewares pour utilisation dans les fichiers de routes
module.exports = { protect, admin };
