/**
 * authController.js — Contrôleur d'authentification
 * 
 * Gère l'inscription (register) et la connexion (login) des utilisateurs.
 * Utilise bcrypt pour le hachage des mots de passe et JWT pour les tokens d'authentification.
 */
const bcrypt = require('bcryptjs');      // Bibliothèque de hachage de mots de passe
const jwt = require('jsonwebtoken');     // Bibliothèque pour générer/vérifier les JSON Web Tokens
const User = require('../models/User'); // Modèle Mongoose pour les utilisateurs

// Clé secrète pour signer les JWT (à définir en production via variable d'environnement)
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key';

/**
 * Génère un token JWT contenant l'ID de l'utilisateur
 * @param {string} id — L'identifiant MongoDB de l'utilisateur
 * @returns {string} Le token JWT signé, valide pendant 1 jour
 */
const signToken = (id) => jwt.sign({ id }, JWT_SECRET, { expiresIn: '3m' });

/**
 * POST /api/auth/register — Inscription d'un nouvel utilisateur
 * 
 * Corps de la requête attendu : { email, password }
 * 
 * Étapes :
 *  1. Valide que l'email et le mot de passe sont fournis
 *  2. Vérifie que l'email n'est pas déjà utilisé
 *  3. Hache le mot de passe avec bcrypt (10 rounds de salage)
 *  4. Détermine le rôle : si l'email contient "admin", le rôle sera 'admin'
 *  5. Crée l'utilisateur en base de données
 *  6. Retourne un token JWT et les informations de l'utilisateur
 */
exports.register = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation des champs obligatoires
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    // Vérification de l'unicité de l'email
    if (await User.findOne({ email })) return res.status(400).json({ message: 'Email already in use' });

    // Hachage du mot de passe (le sel est généré automatiquement avec 10 rounds)
    const hashed = await bcrypt.hash(password, 10);

    // Attribution automatique du rôle admin si l'email contient "admin"
    // (mécanisme de commodité pour le développement — à sécuriser en production)
    const role = email.toLowerCase().includes('admin') ? 'admin' : 'user';

    // Création de l'utilisateur dans MongoDB
    const user = await User.create({ email, password: hashed, role });

    // Réponse : token JWT + données utilisateur (sans le mot de passe)
    res.status(201).json({ token: signToken(user._id), user: { id: user._id, email: user.email, role: user.role } });
  } catch (err) {
    // Erreur serveur inattendue
    res.status(500).json({ message: err.message });
  }
};

/**
 * POST /api/auth/login — Connexion d'un utilisateur existant
 * 
 * Corps de la requête attendu : { email, password }
 * 
 * Étapes :
 *  1. Recherche l'utilisateur par email dans la base de données
 *  2. Compare le mot de passe fourni avec le hash stocké via bcrypt
 *  3. Si les identifiants sont valides, retourne un token JWT + infos utilisateur
 *  4. Sinon, retourne une erreur 401 (non autorisé)
 */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Recherche de l'utilisateur par email
    const user = await User.findOne({ email });

    // Vérification : utilisateur existe ET mot de passe correspond au hash
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: 'Invalid email or password' });

    // Connexion réussie : retour du token et des informations utilisateur
    res.json({ token: signToken(user._id), user: { id: user._id, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
