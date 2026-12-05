import game from "./game-worker.mjs";
import { gamePath, guestPath } from "./game-range.mjs";

const names = /^(?:index\.html|sw\.js(?:\.map)?|assets\/[a-zA-Z0-9_.-]+\.(?:js|css)(?:\.map)?|core\/switch_core\.(?:js|wasm)|fonts\/(?:NotoSans-Regular\.ttf|OFL\.txt|README\.md)|source\/voland-source\.zip)$/;
const mimeTypes = {
  css: "text/css; charset=utf-8",
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  map: "application/json",
  md: "text/plain; charset=utf-8",
  ttf: "font/ttf",
  txt: "text/plain; charset=utf-8",
  wasm: "application/wasm",
  zip: "application/zip",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === gamePath) return game.fetch(request, env);
    if (url.pathname === guestPath.slice(0, -1)) {
      return Response.redirect(new URL(guestPath, url), 308);
    }
    if (!url.pathname.startsWith(guestPath)) return new Response(null, { status: 404 });
    if (!["GET", "HEAD"].includes(request.method)) {
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    const name = url.pathname.slice(guestPath.length) || "index.html";
    if (!names.test(name)) return new Response(null, { status: 404 });

    const key = `site/${name}`;
    const object = request.method === "HEAD"
      ? await env.GAME_FILES.head(key)
      : await env.GAME_FILES.get(key, { onlyIf: request.headers });
    if (!object) return new Response("Game page asset not found", { status: 404 });
    const headers = new Headers({
      "Cache-Control": name.startsWith("assets/") ? "public, max-age=604800, immutable" : "no-cache",
      "Content-Type": mimeTypes[name.split(".").at(-1)],
      "Cross-Origin-Embedder-Policy": "require-corp",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Document-Isolation-Policy": "isolate-and-require-corp",
      "ETag": object.httpEtag,
      "X-Content-Type-Options": "nosniff",
    });
    if (request.method === "GET" && !object.body) {
      return new Response(null, { status: request.headers.has("If-None-Match") ? 304 : 412, headers });
    }
    headers.set("Content-Length", String(object.size));
    if (name.endsWith(".zip")) headers.set("Content-Disposition", 'attachment; filename="voland-source.zip"');
    return new Response(object.body ?? null, { headers });
  },
};
