const CACHE = "moalem-manager-v13";
const ASSETS = ["./", "./index.html", "./styles.css", "./app.js", "./cloud-auth-sync.js", "./subject-management.js", "./smart-tools.js", "./assessment-print-studio.js", "./curriculum-letter-lessons.js", "./vendor/tesseract.min.js", "./vendor/tesseract/worker.min.js", "./vendor/tesseract-core/tesseract-core.wasm.js", "./vendor/tesseract-core/tesseract-core-simd.wasm.js", "./vendor/tesseract-core/tesseract-core-lstm.wasm.js", "./vendor/tesseract-core/tesseract-core-simd-lstm.wasm.js", "./vendor/tesseract-core/tesseract-core.wasm", "./vendor/tesseract-core/tesseract-core-simd.wasm", "./vendor/tesseract-core/tesseract-core-lstm.wasm", "./vendor/tesseract-core/tesseract-core-simd-lstm.wasm", "./vendor/tessdata/ara.traineddata.gz", "./numerals.js", "./vendor/supabase.js", "./manifest.webmanifest", "./assets/icon.svg", "./assets/name-bg.jpg", "./vendor/pdf.mjs", "./vendor/pdf.worker.mjs"];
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
