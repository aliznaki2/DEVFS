/**
 * App.jsx — Composant racine et configuration du routeur
 * 
 * Définit la structure de navigation de l'application :
 * 
 * Routes publiques (accessibles sans authentification) :
 *  - /login    → Page de connexion
 *  - /register → Page d'inscription
 * 
 * Routes protégées (nécessitent un token JWT valide) :
 *  - /dashboard    → Tableau de bord avec statistiques et liste des réunions
 *  - /calendar     → Vue calendrier de toutes les réservations
 *  - /reservations → Liste personnelle des réservations de l'utilisateur
 * 
 * Routes admin (nécessitent le rôle 'admin') :
 *  - /admin/rooms        → Gestion des salles de réunion (CRUD)
 *  - /admin/users        → Gestion des utilisateurs et rôles
 *  - /admin/reservations → Vue de toutes les réservations du système
 * 
 * Le ToastProvider enveloppe toute l'application pour permettre l'affichage
 * de notifications toast depuis n'importe quel composant.
 */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './hooks/useToast';      // Système de notifications toast
import Layout from './components/Layout';               // Mise en page avec sidebar et header
import Login           from './pages/Login';            // Page de connexion
import Register        from './pages/Register';         // Page d'inscription
import Dashboard       from './pages/Dashboard';        // Tableau de bord principal
import CalendarView    from './pages/CalendarView';     // Vue calendrier
import ReservationsPage from './pages/ReservationsPage'; // Mes réservations
import RoomsPage       from './pages/RoomsPage';        // Gestion des salles (admin)
import UsersPage       from './pages/UsersPage';        // Gestion des utilisateurs (admin)
import AllBookingsPage from './pages/AllBookingsPage';  // Toutes les réservations (admin)

/**
 * Guard — Composant de protection des routes authentifiées
 * Vérifie la présence d'un token JWT dans le localStorage.
 * Si absent, redirige automatiquement vers la page de connexion.
 */
const Guard = ({ children }) =>
  localStorage.getItem('token') ? children : <Navigate to="/login" replace />;

/**
 * AdminGuard — Composant de protection des routes admin
 * Vérifie que l'utilisateur connecté a le rôle 'admin'.
 * Si ce n'est pas le cas, redirige vers le tableau de bord.
 */
const AdminGuard = ({ children }) => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  return user.role === 'admin' ? children : <Navigate to="/dashboard" replace />;
};

/**
 * App — Composant principal de l'application
 * Configure le routeur React Router avec toutes les routes de l'application.
 */
export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          {/* Routes publiques — accessibles sans authentification */}
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Routes protégées — enveloppées dans Guard et Layout */}
          {/* Le composant Layout fournit la sidebar et le header communs */}
          <Route element={<Guard><Layout /></Guard>}>
            {/* Redirection de la racine vers le dashboard */}
            <Route index                  element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard"      element={<Dashboard />} />
            <Route path="/calendar"       element={<CalendarView />} />
            <Route path="/reservations"   element={<ReservationsPage />} />

            {/* Routes admin — protégées par AdminGuard en plus de Guard */}
            <Route path="/admin/rooms"        element={<AdminGuard><RoomsPage /></AdminGuard>} />
            <Route path="/admin/users"        element={<AdminGuard><UsersPage /></AdminGuard>} />
            <Route path="/admin/reservations" element={<AdminGuard><AllBookingsPage /></AdminGuard>} />
          </Route>

          {/* Route catch-all — redirige toute URL inconnue vers le dashboard */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  );
}
