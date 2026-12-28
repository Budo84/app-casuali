// Streaming da Google Drive: chiede a Drive solo il pezzo di brano che serve
// al lettore. Non salva nulla sul dispositivo.
const API = "https://www.googleapis.com/drive/v3/files/";
let token = "";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

async function chiediToken(nuovo) {
  if (token && !nuovo) return token;
  const pagine = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  if (!pagine.length) throw new Error("nessuna pagina aperta");
  token = await Promise.any(pagine.map(p => new Promise((ok, no) => {
    const c = new MessageChannel();
    c.port1.onmessage = m => (m.data ? ok(m.data) : no(new Error("accesso negato")));
    p.postMessage({ tipo: "token", nuovo }, [c.port2]);
    setTimeout(() => no(new Error("tempo scaduto")), 25000);
  })));
  return token;
}

async function brano(richiesta, url) {
  const id = url.pathname.split("/stream/")[1];
  const totale = Number(url.searchParams.get("s")), mime = url.searchParams.get("t") || "audio/mpeg";
  const m = /^bytes=(\d*)-(\d*)$/.exec(richiesta.headers.get("range") || "");
  let da = 0, a = totale - 1;
  if (m && m[1]) { da = Number(m[1]); if (m[2]) a = Math.min(a, Number(m[2])); }
  else if (m && m[2]) da = Math.max(0, totale - Number(m[2]));
  if (da > a) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + totale } });

  const chiedi = async nuovo => fetch(API + id + "?alt=media&supportsAllDrives=true", {
    headers: { Authorization: "Bearer " + await chiediToken(nuovo), Range: "bytes=" + da + "-" + a },
    cache: "no-store", signal: richiesta.signal,
  });
  let r = await chiedi(false);
  if (r.status === 401) r = await chiedi(true);
  if (!r.ok) return new Response(null, { status: r.status });
  if (r.status === 200 && da > 0) return new Response(null, { status: 502 });
  const testata = { "Content-Type": mime, "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
  if (r.status === 200) return new Response(r.body, { status: 200, headers: { ...testata, "Content-Length": String(totale) } });
  testata["Content-Length"] = String(a - da + 1);
  if (m) testata["Content-Range"] = "bytes " + da + "-" + a + "/" + totale;
  return new Response(r.body, { status: m ? 206 : 200, headers: testata });
}

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.origin === location.origin && url.pathname.includes("/stream/"))
    e.respondWith(brano(e.request, url).catch(() => new Response(null, { status: 503 })));
});
