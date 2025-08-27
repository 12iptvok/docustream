// Nombre del caché y archivos esenciales para funcionar offline
const CACHE_NAME = 'docustream-v1.2';
const STATIC_FILES = [
  './index.html',
  './manifest.json',
  'https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  // No puedes cachear fuentes o CSS externos directamente por CORS,
  // pero el navegador los gestionará si están en uso
];

// Instalación: cachear recursos estáticos
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(STATIC_FILES)
          .catch(err => console.warn('Algunos recursos no se pudieron cachear:', err));
      })
      .then(() => self.skipWaiting())
  );
});

// Activación: limpiar cachés antiguos
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter(name => name !== CACHE_NAME)
                  .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Interceptar solicitudes y servir desde caché cuando sea posible
self.addEventListener('fetch', (event) => {
  // Solo manejar solicitudes del mismo origen (tu app)
  if (event.request.url.startsWith(self.location.origin)) {
    event.respondWith(
      caches.match(event.request)
        .then((response) => {
          // Si está en caché, devuélvelo
          if (response) {
            return response;
          }

          // Si no, haz la solicitud a la red
          return fetch(event.request)
            .then((networkResponse) => {
              // Si la respuesta es válida, guárdala en caché
              if (networkResponse && networkResponse.status === 200) {
                const responseClone = networkResponse.clone();
                caches.open(CACHE_NAME).then((cache) => {
                  cache.put(event.request, responseClone);
                });
              }
              return networkResponse;
            })
            .catch(() => {
              // Si no hay red ni caché, muestra una alternativa básica
              if (event.request.mode === 'navigate') {
                return new Response(`
                  <html>
                  <head><title>DocuStream</title><meta name="viewport" content="width=device-width,initial-scale=1"></head>
                  <body style="background:#0a0a0a;color:white;font-family:Arial;text-align:center;padding:50px;">
                    <h1>📴 Sin conexión</h1>
                    <p>No hay internet. Conéctate para ver los documentales.</p>
                  </body>
                  </html>
                `, { headers: { 'Content-Type': 'text/html' } });
              }
            });
        })
    );
  } else {
    // Para recursos externos (como videos), no interferimos
    event.passThroughOnException();
  }
});

// Notificaciones (opcional - futuro uso)
self.addEventListener('push', () => {
  // Podrías notificar sobre nuevos documentales
});