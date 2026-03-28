/**
 * reservationController.js — Contrôleur des réservations
 * ─────────────────────────────────────────────────────────────────
 * Gère toute la logique métier des réservations de salles :
 * 
 *  1. Lister les réservations (admin = toutes, utilisateur = les siennes)
 *  2. Créer une réservation :
 *       a. Valider les données d'entrée
 *       b. Vérifier les conflits d'horaire (chevauchement)
 *       c. Générer un QR code avec les infos de la réunion
 *       d. Sauvegarder en base MongoDB
 *       e. Envoyer des emails aux participants (en arrière-plan)
 *  3. Supprimer une réservation (propriétaire ou admin)
 *  4. Récupérer le QR code d'une réservation spécifique
 */
const QRCode      = require('qrcode');            // Bibliothèque pour générer des QR codes
const Reservation = require('../models/Reservation'); // Modèle Mongoose pour les réservations
const Room        = require('../models/Room');         // Modèle Mongoose pour les salles
const { sendMeetingEmails } = require('../services/emailService'); // Service d'envoi d'emails

/**
 * Configuration des champs à peupler (populate) lors des requêtes Mongoose.
 * - user : récupère uniquement le champ 'email' de l'utilisateur associé
 * - room : récupère les champs 'name' et 'capacity' de la salle associée
 */
const POPULATE = [
  { path: 'user', select: 'email' },
  { path: 'room', select: 'name capacity' },
];

/**
 * ── 1. GET /api/reservations ─────────────────────────────────────
 * Liste les réservations.
 * - Un admin voit TOUTES les réservations du système
 * - Un utilisateur normal ne voit que SES propres réservations
 * Les résultats sont triés par date de début croissante.
 */
exports.list = async (req, res) => {
  try {
    // Filtre conditionnel : vide pour admin (= toutes), ou filtré par user ID
    const filter = req.user.role === 'admin' ? {} : { user: req.user._id };

    // Requête avec population des références (user et room) et tri par startTime
    const data   = await Reservation.find(filter).populate(POPULATE).sort('startTime');
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * ── 2. POST /api/reservations ────────────────────────────────────
 * Crée une nouvelle réservation.
 * Route protégée — tout utilisateur authentifié peut réserver une salle.
 * 
 * Corps de la requête attendu :
 *  { room, startTime, endTime, title?, description?, participants[]? }
 */
exports.create = async (req, res) => {
  try {
    const { room, startTime, endTime, title, description, participants } = req.body;

    // Conversion des chaînes de date en objets Date JavaScript
    const start = new Date(startTime);
    const end   = new Date(endTime);

    // ── a) Validation de base ──────────────────────────────────
    // Vérifie que les champs obligatoires sont présents
    if (!room || !startTime || !endTime)
      return res.status(400).json({ message: 'room, startTime, and endTime are required.' });

    // Vérifie que la date de début est antérieure à la date de fin
    if (start >= end)
      return res.status(400).json({ message: 'Start time must be before end time.' });

    // ── b) Vérification que la salle existe ──────────────────
    const roomDoc = await Room.findById(room);
    if (!roomDoc)
      return res.status(400).json({ message: 'Room not found.' });

    // ── c) Détection de chevauchement (conflit d'horaire) ─────
    // Un chevauchement existe quand :
    //   réservation_existante.startTime < nouvelle_fin
    //   ET réservation_existante.endTime > nouveau_début
    // Cela couvre tous les cas : inclusion totale, partielle, et égalité
    const conflict = await Reservation.findOne({
      room,
      $and: [
        { startTime: { $lt: end   } },  // La réservation existante commence avant la fin de la nouvelle
        { endTime:   { $gt: start } },  // La réservation existante finit après le début de la nouvelle
      ],
    });

    // Si un conflit est détecté, on retourne une erreur 409 (Conflict) avec les détails
    if (conflict) {
      const cs = conflict.startTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      const ce = conflict.endTime.toLocaleTimeString('en-US',   { hour: '2-digit', minute: '2-digit' });
      return res.status(409).json({
        message: `"${roomDoc.name}" is already booked from ${cs} to ${ce} on that day.`,
      });
    }

    // ── d) Génération du QR code ─────────────────────────────
    // Le QR code encode un résumé de la réunion au format JSON.
    // Il peut être scanné pour afficher rapidement les détails.
    const qrPayload = JSON.stringify({
      title:        title        || 'Meeting',
      room:         roomDoc.name,
      capacity:     roomDoc.capacity,
      start:        start.toLocaleString(),
      end:          end.toLocaleString(),
      organizer:    req.user.email,
      participants: participants || [],
      description:  description  || '',
    });

    // Génère une image PNG du QR code encodée en Base64 (format data URL)
    // Résultat : "data:image/png;base64,..."
    const qrCode = await QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: 'M',  // Niveau de correction d'erreur moyen
      width: 300,                  // Largeur en pixels
      margin: 2,                   // Marge autour du QR code
    });

    // ── e) Sauvegarde en base MongoDB ───────────────────────
    const saved = await Reservation.create({
      user:         req.user._id,           // ID de l'utilisateur qui crée la réservation
      room,                                  // ID de la salle réservée
      startTime:    start,                   // Date/heure de début
      endTime:      end,                     // Date/heure de fin
      title:        title       || 'Meeting', // Titre de la réunion (par défaut "Meeting")
      description:  description || '',        // Description optionnelle
      participants: participants || [],       // Liste d'emails des participants
      qrCode,                                // QR code en Base64 (data URL PNG)
    });

    // Peuple les références (user et room) pour la réponse API
    const populated = await saved.populate(POPULATE);

    // ── f) Envoi d'emails (non-bloquant) ────────────────────
    // On n'attend PAS la fin de l'envoi — la réponse HTTP est retournée immédiatement.
    // Les emails sont envoyés en arrière-plan. Les erreurs sont uniquement loguées.
    sendMeetingEmails({
      reservation: populated,
      room:        roomDoc,
      organizer:   req.user.email,
    }).catch(err => console.error('[Email] Async error:', err.message));

    // Retourne la réservation créée avec le statut 201 (Created)
    res.status(201).json(populated);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * ── 3. DELETE /api/reservations/:id ──────────────────────────────
 * Supprime (annule) une réservation.
 * - Le propriétaire peut annuler sa propre réservation
 * - Un admin peut annuler n'importe quelle réservation
 */
exports.remove = async (req, res) => {
  try {
    // Recherche de la réservation par son ID (passé dans l'URL)
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation)
      return res.status(404).json({ message: 'Reservation not found.' });

    // Vérifie si l'utilisateur connecté est le propriétaire de la réservation
    const isOwner = reservation.user.toString() === req.user._id.toString();

    // Seul le propriétaire ou un admin peut supprimer
    if (!isOwner && req.user.role !== 'admin')
      return res.status(403).json({ message: 'You are not allowed to cancel this reservation.' });

    // Suppression de la réservation en base
    await reservation.deleteOne();
    res.json({ message: 'Reservation cancelled successfully.' });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * ── 4. GET /api/reservations/:id/qr ──────────────────────────────
 * Récupère le QR code (PNG en Base64) d'une réservation spécifique.
 * Accessible uniquement au propriétaire de la réservation ou à un admin.
 */
exports.getQR = async (req, res) => {
  try {
    // Récupère uniquement les champs qrCode et user pour vérifier les droits d'accès
    const reservation = await Reservation.findById(req.params.id).select('qrCode user');
    if (!reservation)
      return res.status(404).json({ message: 'Reservation not found.' });

    // Vérification des droits : propriétaire ou admin
    const isOwner = reservation.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Not authorized.' });

    // Retourne le QR code en Base64
    res.json({ qrCode: reservation.qrCode });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
