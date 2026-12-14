const CACHE = "moalem-manager-v16";
const ASSETS = ["./", "./index.html", "./styles.css", "./app.js", "./cloud-auth-sync.js", "./subject-management.js", "./smart-tools.js", "./assessment-print-studio.js", "./curriculum-letter-lessons.js", "./curriculum/arabic-grade-1-letter-lessons.json", "./numerals.js", "./vendor/supabase.js", "./manifest.webmanifest", "./assets/icon.svg", "./assets/name-bg.jpg", "./vendor/pdf.mjs", "./vendor/pdf.worker.mjs"];
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS))));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request).then(response => {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(event.request, copy));
    return response;
  }).catch(() => caches.match("./index.html"))));
});
