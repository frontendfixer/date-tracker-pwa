// Older installations never sent SKIP_WAITING. Only bypass that first wait:
// once a prompt-capable worker has activated, wait for the user's decision.
const promptSupport = 'since-update-prompt-v1'
self.addEventListener('install', (event) => {
  if (self.registration.active) {
    event.waitUntil(
      caches.has(promptSupport).then((supported) => {
        if (!supported) return self.skipWaiting()
      }),
    )
  }
})
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.open(promptSupport))
})
