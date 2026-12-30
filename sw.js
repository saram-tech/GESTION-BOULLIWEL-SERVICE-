'use strict';
/* BOULLIWEL PRO — Service Worker (sw.js)
   Stratégie « Cache First » : à CHAQUE modification d'index.html (ou d'un autre
   fichier de l'app shell), incrémenter CACHE_VERSION, sinon les téléphones
   gardent l'ancienne version. */

const CACHE_VERSION = 'v349'; // index.html V1.85 — formulaire de commande simplifié. Avant : index.html V1.84 — commande client simplifiée. Avant : index.html V1.83 — thèmes. Avant : index.html V1.82 — détection des mises à jour. Avant : index.html V1.81 — contrôle avant envoi. Avant : index.html V1.80 — Cmd horodaté (plus de retour en arrière). Avant : index.html V1.79 — nettoyage. Avant : index.html V1.78 — tableau de commande. Avant : index.html V1.77 — limites de la recherche corrigées. Avant : index.html V1.76 — barre de recherche : résultat affiché au clic. Avant : index.html V1.75 — barres de recherche d'écran supprimées.
const CACHE_NAME = 'boulliwel-pro-' + CACHE_VERSION;

const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './favicon.ico',
  './icon-192.png',
  './icon-512.png'
];

// INSTALL — mise en cache de l'app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL.map((u) => new Request(u, { cache: 'reload' })))) // jamais une vieille copie du navigateur
      .then(() => self.skipWaiting())
      .catch((err) => console.error('[SW] Échec de mise en cache initiale :', err))
  );
});

// ACTIVATE — suppression des anciens caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('boulliwel-pro-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// FETCH — Cache First, puis mise à jour en arrière-plan
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        fetchAndUpdateCache(event.request).catch(() => {}); // hors ligne : silencieux
        return cached;
      }
      return fetchAndUpdateCache(event.request).catch(() => offlineFallback(event.request));
    })
  );
});

function fetchAndUpdateCache(request) {
  return fetch(request).then((response) => {
    if (response && response.status === 200) {
      const clone = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
    }
    return response;
  });
}

function offlineFallback(request) {
  if (request.mode === 'navigate') {
    return caches.match('./index.html');
  }
  return Promise.reject('Ressource indisponible hors ligne.');
}
