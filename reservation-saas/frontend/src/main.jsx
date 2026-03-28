/**
 * main.jsx — Point d'entrée de l'application React
 * 
 * Ce fichier initialise l'application :
 *  1. Importe React et ReactDOM pour le rendu
 *  2. Charge les styles globaux (index.css)
 *  3. Monte le composant racine <App /> dans l'élément HTML #root
 *  4. Le mode StrictMode active des vérifications supplémentaires en développement
 *     (double rendu des composants, détection des effets non nettoyés, etc.)
 */
import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'       // Feuille de styles globale de l'application
import App from './App.jsx' // Composant racine contenant le routeur et la logique de navigation

// Crée la racine React et monte l'application dans l'élément DOM #root (défini dans index.html)
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
