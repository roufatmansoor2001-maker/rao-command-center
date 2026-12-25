const CACHE = "rao-shell-v3-14";
const VOICE_RUNTIME = "rao-voice-runtime-v1";
const TTS_RUNTIME = "rao-tts-runtime-v1";
const BASE = new URL("./", self.registration.scope);
const ASSETS = ["index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "webllm.js", "voice-worker-v3.js", "piper-worker-v3.js", "jarvis-all.js?v=20261225-3", "jarvis-agent-constellation.js?v=20261225-3", "jarvis-runtime-bridge.js?v=20261225-3", "rao-collaborator-office.js?v=20261225-3"];
const leases = new Map();
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(p => new Request(new URL(p, BASE).href, {cache:"reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("rao-shell-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", event => {
  if (!event.source || !event.source.id || !event.source.url) return;
  const source = new URL(event.source.url);
  if (source.origin !== BASE.origin || !source.pathname.startsWith(BASE.pathname)) return;
  if (event.data?.type === "MODEL_DOWNLOAD_START") leases.set(event.source.id, Date.now() + 3600000);
  if (event.data?.type === "MODEL_DOWNLOAD_END") leases.delete(event.source.id);
  event.ports[0]?.postMessage({ok:true});
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  const inside = url.origin === BASE.origin && url.pathname.startsWith(BASE.pathname);
  if (!inside) {
    const local = url.origin === "http://127.0.0.1:11434";
    const modelHost = url.protocol === "https:" && ["huggingface.co", "raw.githubusercontent.com"].includes(url.hostname);
    const piperRuntime = url.origin === "https://cdn.jsdelivr.net" &&
      /^\/npm\/@diffusionstudio\/piper-wasm@1\.0\.0\/build\/piper_phonemize\.(data|wasm)$/.test(url.pathname);
    if (local || ((modelHost || piperRuntime) && (leases.get(event.clientId) || 0) > Date.now())) return;
    event.respondWith(Promise.resolve(new Response("External access disabled", {status:403})));
    return;
  }
  if (event.request.method !== "GET") return;
  if(event.request.mode === "navigate"){
    event.respondWith(fetch(event.request,{cache:"no-cache"}).then(async response=>{
      if(response.ok){let cache=await caches.open(CACHE);await cache.put(new URL("index.html",BASE).href,response.clone())}
      return response;
    }).catch(async()=>await caches.match(new URL("index.html",BASE).href,{cacheName:CACHE})||Response.error()));
    return;
  }
  const key = event.request.mode === "navigate" ? new URL("index.html", BASE).href : event.request;
  event.respondWith(caches.open(CACHE).then(async cache =>
    (await cache.match(key)) || (await caches.match(key, {cacheName: VOICE_RUNTIME})) || (await caches.match(key, {cacheName: TTS_RUNTIME})) || fetch(event.request)));
});
