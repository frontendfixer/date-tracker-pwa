// Only the reminder timestamp crosses into the worker. Never pass tracker data.
const tag = 'since-weekly'
const week = 7 * 24 * 60 * 60 * 1000
async function reminders(action) {
  const cache = await caches.open(tag)
  const key = '/.since-weekly'
  if (action === 'stop') return cache.delete(key)
  const previous = await cache.match(key)
  if (action === 'check') {
    if (!previous || Date.now() - Number(await previous.text()) < week) return
    await self.registration.showNotification('Since', {
      body: 'Your weekly check-in is ready.',
      icon: '/icons/since-bloom-192.png',
      tag,
    })
  }
  await cache.put(key, new Response(String(Date.now())))
}
self.addEventListener('message', (event) => {
  const { type, action } = event.data || {}
  if (type === tag && ['start', 'stop', 'check'].includes(action)) {
    event.waitUntil(reminders(action))
  }
})
self.addEventListener('periodicsync', (event) => {
  if (event.tag === tag) event.waitUntil(reminders('check'))
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window' })
      .then((windows) => (windows.length ? windows[0].focus() : self.clients.openWindow('/'))),
  )
})
