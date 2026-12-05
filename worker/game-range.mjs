export const guestPath = "/games/smash-ultimate/";
export const gamePath = `${guestPath}api/game.nca`;
export const gameKey = "ssbu/13.0.4/01006A800016E000.nca";
export const gameSize = 17_652_757_504;
const maxRead = 1024 * 1024;

export function parseRange(header, size) {
  const match = /^bytes=(\d+)-(\d+)$/.exec(header ?? "");
  if (!match) return null;
  const offset = Number(match[1]);
  const end = Number(match[2]);
  const length = end - offset + 1;
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(end) ||
      end >= size || length < 1 || length > maxRead) return null;
  return { offset, end, length };
}

export function gameHeaders(size, etag, range = null) {
  const headers = new Headers({
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "Content-Length": String(range?.length ?? size),
    "Content-Type": "application/octet-stream",
    "Cross-Origin-Resource-Policy": "same-origin",
    "ETag": etag,
    "X-Content-Type-Options": "nosniff",
  });
  if (range) headers.set("Content-Range", `bytes ${range.offset}-${range.end}/${size}`);
  return headers;
}

export function parseGameRead(url, headers, size) {
  const block = url.searchParams.get("block");
  if (block === null) {
    return { range: parseRange(headers.get("Range"), size), etag: headers.get("If-Match"), cacheable: false };
  }
  const index = /^\d+$/.test(block) ? Number(block) : -1;
  const offset = index * maxRead;
  if (!Number.isSafeInteger(offset) || offset < 0 || offset >= size) {
    return { range: null, etag: null, cacheable: true };
  }
  const length = Math.min(maxRead, size - offset);
  return { range: { offset, end: offset + length - 1, length },
    etag: url.searchParams.get("version"), cacheable: true };
}

export function gameReadResponse(body, size, etag, range, cacheable) {
  const headers = gameHeaders(size, etag, range);
  if (cacheable) {
    // Each block is a whole representation of its unique, versioned URL.
    // Browsers can cache these 200 responses without partial-response support.
    headers.set("X-Game-Content-Range", headers.get("Content-Range"));
    headers.delete("Content-Range");
    headers.set("Cache-Control", "private, max-age=604800, immutable");
  }
  return new Response(body, { headers, status: cacheable ? 200 : 206 });
}

export function rangeNotSatisfiable(size) {
  return new Response(null, {
    status: 416,
    headers: { "Content-Range": `bytes */${size}`, "Cache-Control": "no-store" },
  });
}
