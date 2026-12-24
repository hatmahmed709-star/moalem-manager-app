const CACHE = "moalem-manager-v18";
const ASSETS = ["./", "./index.html", "./styles.css", "./app.js", "./cloud-auth-sync.js", "./report-export.js", "./report-formats.js", "./subject-management.js", "./smart-tools.js", "./assessment-print-studio.js", "./curriculum-letter-lessons.js", "./curriculum/arabic-grade-1-letter-lessons.json", "./numerals.js", "./vendor/supabase.js", "./manifest.webmanifest", "./assets/icon.svg", "./assets/name-bg.jpg", "./vendor/pdf.mjs", "./vendor/pdf.worker.mjs", "./assets/fonts/almarai-regular.ttf", "./assets/fonts/amiri-regular.ttf", "./assets/fonts/aref-ruqaa-regular.ttf", "./assets/fonts/cairo-variable.ttf", "./assets/fonts/changa-variable.ttf", "./assets/fonts/el-messiri-variable.ttf", "./assets/fonts/gulzar-regular.ttf", "./assets/fonts/ibm-plex-sans-arabic-regular.ttf", "./assets/fonts/lateef-regular.ttf", "./assets/fonts/lemonada-variable.ttf", "./assets/fonts/mada-variable.ttf", "./assets/fonts/markazi-text-variable.ttf", "./assets/fonts/mirza-regular.ttf", "./assets/fonts/noto-kufi-arabic-variable.ttf", "./assets/fonts/noto-naskh-arabic-variable.ttf", "./assets/fonts/noto-sans-arabic-variable.ttf", "./assets/fonts/tajawal-regular.ttf", "./assets/fonts/reem-kufi-variable.ttf", "./assets/fonts/readex-pro-variable.ttf", "./assets/fonts/scheherazade-new-regular.ttf"];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Warm every known local dependency independently. One optional font or
    // document missing must not prevent the application shell from installing.
    await Promise.allSettled(ASSETS.map(async asset => {
      const response = await fetch(asset, { cache: "reload" });
      if (response.ok) await cache.put(asset, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)));
  await self.clients.claim();
})()));

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);
      if (response && response.ok && response.type !== "opaque") {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)));
      }
      return response;
    } catch (_) {
      if (request.mode === "navigate") {
        const shell = await caches.match("./index.html");
        if (shell) return shell;
      }
      // Never answer a missing script/style/font with index.html: that creates
      // misleading HTML-as-JavaScript failures during offline startup.
      return new Response("هذا المورد غير محفوظ على الجهاز. اتصل بالإنترنت ثم أعد فتح التطبيق.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
      });
    }
  })());
});
