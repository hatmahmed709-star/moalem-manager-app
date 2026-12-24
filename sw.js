const CACHE = "moalem-manager-v17";
const ASSETS = ["./", "./index.html", "./styles.css", "./app.js", "./cloud-auth-sync.js", "./report-export.js", "./report-formats.js", "./subject-management.js", "./smart-tools.js", "./assessment-print-studio.js", "./curriculum-letter-lessons.js", "./curriculum/arabic-grade-1-letter-lessons.json", "./numerals.js", "./vendor/supabase.js", "./manifest.webmanifest", "./assets/icon.svg", "./assets/name-bg.jpg", "./vendor/pdf.mjs", "./vendor/pdf.worker.mjs", "./assets/fonts/almarai-regular.ttf", "./assets/fonts/amiri-regular.ttf", "./assets/fonts/aref-ruqaa-regular.ttf", "./assets/fonts/cairo-variable.ttf", "./assets/fonts/changa-variable.ttf", "./assets/fonts/el-messiri-variable.ttf", "./assets/fonts/gulzar-regular.ttf", "./assets/fonts/ibm-plex-sans-arabic-regular.ttf", "./assets/fonts/lateef-regular.ttf", "./assets/fonts/lemonada-variable.ttf", "./assets/fonts/mada-variable.ttf", "./assets/fonts/markazi-text-variable.ttf", "./assets/fonts/mirza-regular.ttf", "./assets/fonts/noto-kufi-arabic-variable.ttf", "./assets/fonts/noto-naskh-arabic-variable.ttf", "./assets/fonts/noto-sans-arabic-variable.ttf", "./assets/fonts/tajawal-regular.ttf", "./assets/fonts/reem-kufi-variable.ttf", "./assets/fonts/readex-pro-variable.ttf", "./assets/fonts/scheherazade-new-regular.ttf"];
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
