/**
 * emailService.js — Service d'envoi d'emails de confirmation de réunion
 * ───────────────────────────────────────────────────────────────
 * Envoie un email HTML stylisé avec le QR code en pièce jointe
 * à chaque participant d'une réunion nouvellement créée.
 *
 * Configuration requise (variables d'environnement dans .env) :
 *   EMAIL_USER  — Identifiant SMTP (ex: votre_email@gmail.com)
 *   EMAIL_PASS  — Mot de passe d'application Gmail ou mot de passe SMTP
 *   EMAIL_HOST  — Hôte SMTP (par défaut : smtp.gmail.com)
 *   EMAIL_PORT  — Port SMTP (par défaut : 587)
 *
 * Si EMAIL_USER n'est pas défini, la fonction s'arrête silencieusement
 * et l'application continue de fonctionner — les emails sont simplement ignorés.
 *
 * Configuration Gmail :
 *   1. Activer la validation en 2 étapes sur votre compte Google
 *   2. Aller sur https://myaccount.google.com/apppasswords
 *   3. Générer un mot de passe d'application pour "Messagerie"
 *   4. Utiliser ce mot de passe comme EMAIL_PASS
 *
 * Test gratuit (sans vrai envoi) :
 *   Obtenez des identifiants de test sur https://ethereal.email
 *   EMAIL_HOST=smtp.ethereal.email
 */
const nodemailer = require('nodemailer'); // Bibliothèque Node.js pour l'envoi d'emails via SMTP

/**
 * Crée et configure le transport SMTP (connexion au serveur d'email)
 * à partir des variables d'environnement.
 * 
 * @returns {object} Instance de transport nodemailer prête à envoyer des emails
 */
const createTransport = () =>
  nodemailer.createTransport({
    host:   process.env.EMAIL_HOST   || 'smtp.gmail.com',  // Serveur SMTP
    port:   Number(process.env.EMAIL_PORT || 587),          // Port SMTP (587 = TLS, 465 = SSL)
    secure: process.env.EMAIL_PORT === '465',               // true uniquement pour le port 465 (SSL)
    auth: {
      user: process.env.EMAIL_USER,  // Identifiant email
      pass: process.env.EMAIL_PASS,  // Mot de passe / mot de passe d'application
    },
  });

/**
 * sendMeetingEmails — Envoie les emails de confirmation de réunion
 * 
 * Envoie un email HTML stylisé (thème sombre) avec le QR code en pièce jointe
 * à chaque participant et à l'organisateur de la réunion.
 *
 * @param {object} params
 * @param {object} params.reservation  — Document Mongoose Reservation (avec populate)
 * @param {object} params.room         — Document Mongoose Room
 * @param {string} params.organizer    — Adresse email de l'organisateur
 */
exports.sendMeetingEmails = async ({ reservation, room, organizer }) => {
  // ── Vérification des identifiants — si absents, on saute l'envoi ──
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log('[Email] EMAIL_USER / EMAIL_PASS not set — skipping email send.');
    console.log('[Email] To enable: copy .env.example → .env and fill in credentials.');
    return; // Sortie silencieuse — pas d'erreur
  }

  // Création de la connexion au serveur SMTP
  const transport = createTransport();

  // ── Formatage des dates pour l'affichage dans l'email ──────────
  // Date de début : format complet (ex: "Monday, March 28, 2026, 09:00 AM")
  const startStr = new Date(reservation.startTime).toLocaleString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
  // Date de fin : uniquement l'heure (ex: "10:00 AM")
  const endStr = new Date(reservation.endTime).toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit',
  });

  // ── Construction du corps HTML de l'email ──────────────────────
  // Email au design sombre et professionnel, avec les détails de la réunion
  const html = `
  <div style="font-family:Inter,Arial,sans-serif;max-width:540px;margin:auto;background:#0d1117;color:#e6edf3;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.1)">
    
    <!-- En-tête de l'email -->
    <div style="background:#1c2330;padding:24px 32px;border-bottom:1px solid rgba(255,255,255,.08)">
      <h1 style="margin:0;font-size:18px;font-weight:700;color:#fff">
        📅 Meeting Invitation
      </h1>
    </div>

    <!-- Corps principal -->
    <div style="padding:28px 32px">
      <!-- Titre de la réunion -->
      <h2 style="margin:0 0 6px;font-size:22px;font-weight:700;color:#fff">
        ${reservation.title || 'Meeting'}
      </h2>
      <!-- Description optionnelle -->
      ${reservation.description
        ? `<p style="color:#7d8590;margin:0 0 24px;line-height:1.6">${reservation.description}</p>`
        : '<div style="margin-bottom:24px"></div>'}

      <!-- Tableau des détails de la réunion -->
      <table style="width:100%;border-collapse:collapse">
        <tr>
          <td style="padding:10px 0;color:#7d8590;width:110px;vertical-align:top">🏢 Room</td>
          <td style="color:#e6edf3;font-weight:600">${room.name} <span style="color:#7d8590;font-weight:400">(capacity: ${room.capacity})</span></td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#7d8590;vertical-align:top">📅 Starts</td>
          <td style="color:#e6edf3;font-weight:600">${startStr}</td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#7d8590;vertical-align:top">⏰ Ends</td>
          <td style="color:#e6edf3;font-weight:600">${endStr}</td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#7d8590;vertical-align:top">👤 Organizer</td>
          <td style="color:#e6edf3;font-weight:600">${organizer}</td>
        </tr>
        <!-- Liste des participants (si présents) -->
        ${reservation.participants?.length
          ? `<tr>
              <td style="padding:10px 0;color:#7d8590;vertical-align:top">👥 Participants</td>
              <td style="color:#e6edf3">${reservation.participants.join(', ')}</td>
             </tr>`
          : ''}
      </table>

      <!-- Note sur le QR code joint -->
      <div style="margin-top:28px;padding:16px;background:#161b22;border-radius:10px;border:1px solid rgba(255,255,255,.07)">
        <p style="margin:0;font-size:13px;color:#7d8590">
          📲 A <strong style="color:#e6edf3">QR code</strong> is attached to this email.
          Scan it to quickly view all meeting details.
        </p>
      </div>
    </div>

    <!-- Pied de page -->
    <div style="padding:16px 32px;background:#161b22;border-top:1px solid rgba(255,255,255,.07)">
      <p style="margin:0;font-size:12px;color:#7d8590">
        Sent by <strong style="color:#4f8ef7">SaaSReserve</strong> · Do not reply to this email.
      </p>
    </div>
  </div>
  `;

  // ── Construction de la liste des destinataires ──────────────────
  // Combine les participants et l'organisateur, supprime les doublons et les valeurs vides
  const recipients = [
    ...(reservation.participants || []),
    organizer,
  ].filter(Boolean).map(e => e.toLowerCase()); // Normalisation en minuscules
  const unique = [...new Set(recipients)]; // Suppression des doublons avec un Set

  // ── Préparation de la pièce jointe QR code (si disponible) ─────
  const attachments = [];
  if (reservation.qrCode) {
    // Le QR code est stocké en data URL : "data:image/png;base64,<données>"
    // On extrait uniquement la partie Base64 (après la virgule)
    const base64Data = reservation.qrCode.split(',')[1];
    if (base64Data) {
      attachments.push({
        filename: 'meeting-qr.png',    // Nom du fichier joint
        content:  base64Data,           // Contenu en Base64
        encoding: 'base64',            // Type d'encodage
        contentType: 'image/png',      // Type MIME
      });
    }
  }

  // ── Envoi d'un email par destinataire ──────────────────────────
  // Boucle sur chaque destinataire unique et envoie l'email individuellement
  for (const to of unique) {
    try {
      const info = await transport.sendMail({
        from:    `"SaaSReserve" <${process.env.EMAIL_USER}>`, // Expéditeur affiché
        to,                                                    // Destinataire
        subject: `📅 ${reservation.title || 'Meeting'} – Room ${room.name}`, // Objet de l'email
        html,                                                  // Corps HTML
        attachments,                                           // Pièces jointes (QR code)
      });
      console.log(`[Email] ✓ Sent to ${to} — ${info.messageId}`);
    } catch (err) {
      // En cas d'erreur pour un destinataire, on continue avec les autres
      // L'erreur est uniquement loguée, elle ne crashe pas le serveur
      console.error(`[Email] ✗ Failed for ${to}:`, err.message);
    }
  }
};
