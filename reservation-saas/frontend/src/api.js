/** ─────────────────────────────────────────────────────────────────────────
 *  api.js  —  All HTTP calls to backend in one place.
 *  Auto-logout on 401/403 (expired/invalid token).
 * ──────────────────────────────────────────────────────────────────────── */

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const authHeader = () => {
  const t = localStorage.getItem('token');
  return t ? { Authorization: `Bearer ${t}` } : {};
};

const req = async (path, opts = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...authHeader(), ...opts.headers },
    ...opts
  });
  if (res.status === 401 || res.status === 403) {
    localStorage.clear();
    window.location.href = '/login';
    throw new Error('Session expired. Please log in again.');
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
};

export const api = {
  // ── Auth ──────────────────────────────────────────────────────
  login:    (email, password) => req('/auth/login',    { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (email, password) => req('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }),

  // ── Rooms ──────────────────────────────────────────────────────
  getRooms:   ()     => req('/rooms'),
  createRoom: (body) => req('/rooms',       { method: 'POST',   body: JSON.stringify(body) }),
  deleteRoom: (id)   => req(`/rooms/${id}`, { method: 'DELETE' }),

  // ── Reservations ───────────────────────────────────────────────
  getReservations: ()     => req('/reservations'),
  /**
   * Create a reservation.
   * @param {object} body — { room, startTime, endTime, title, description, participants[] }
   */
  createReservation: (body)  => req('/reservations',       { method: 'POST',   body: JSON.stringify(body) }),
  deleteReservation: (id)    => req(`/reservations/${id}`, { method: 'DELETE' }),
  getReservationQR:  (id)    => req(`/reservations/${id}/qr`),

  // ── Users (admin only) ─────────────────────────────────────────
  getUsers:    ()          => req('/users'),
  setUserRole: (id, role)  => req(`/users/${id}/role`, { method: 'PUT',    body: JSON.stringify({ role }) }),
  deleteUser:  (id)        => req(`/users/${id}`,       { method: 'DELETE' }),
};
