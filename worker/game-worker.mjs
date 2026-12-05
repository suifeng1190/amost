import { gameHeaders, gameKey, gamePath, gameReadResponse, gameSize, parseGameRead, rangeNotSatisfiable } from "./game-range.mjs";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== gamePath) {
      return new Response("Not found", { status: 404 });
    }
    if (request.method === "HEAD") {
      const object = await env.GAME_FILES.head(gameKey);
      if (!object || object.size !== gameSize) return new Response(null, { status: 503 });
      return new Response(null, { headers: gameHeaders(gameSize, object.httpEtag) });
    }
    if (request.method !== "GET") {
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    }

    const { range, etag, cacheable } = parseGameRead(url, request.headers, gameSize);
    if (!range) return rangeNotSatisfiable(gameSize);
    if (!/^"[^"*,]+"$/.test(etag ?? "")) return new Response(null, { status: 428 });
    const object = await env.GAME_FILES.get(gameKey, {
      range: { offset: range.offset, length: range.length },
      onlyIf: new Headers({ "If-Match": etag }),
    });
    if (!object || object.size !== gameSize) {
      await object?.body?.cancel();
      return new Response(null, { status: 503 });
    }
    if (!object.body || object.httpEtag !== etag) {
      await object.body?.cancel();
      return new Response(null, { status: 412 });
    }
    return gameReadResponse(object.body, gameSize, etag, range, cacheable);
  },
};
