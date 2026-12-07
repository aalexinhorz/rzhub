// Service worker de rzhub.es: solo recibe notificaciones push (no guarda caché).
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))

self.addEventListener('push', e => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { titulo: e.data?.text() } }
  e.waitUntil(self.registration.showNotification(d.titulo || 'RZ Hub', {
    body: d.cuerpo || '',
    icon: '/icono-192.png',
    badge: '/icono-192.png',
    tag: d.tag,
    data: { url: d.url || '/' },
  }))
})

self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = new URL(e.notification.data?.url || '/', self.location.origin).href
  e.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const propia = ventanas.find(v => v.url.startsWith(self.location.origin))
    if (propia && url.startsWith(self.location.origin)) { await propia.focus(); return propia.navigate(url) }
    return self.clients.openWindow(url)
  })())
})
