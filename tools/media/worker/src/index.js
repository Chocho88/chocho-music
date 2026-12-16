// chocho-media: serves the site's pictures from the R2 bucket "chocho-media" (bound as MEDIA).
// Only GET / HEAD of clips/p/*.jpg, clips/t/*.jpg, clips/m/*.webp, clips/a/*.webp, clips/h/*.webp. Everything else is 404.
// Answers are kept in Cloudflare's edge cache, so a repeat request does not reach R2.
// The files never change under the same name, so they are cached for a year ("immutable").

const OK = /^clips\/(p|t)\/[A-Za-z0-9_-]+\.jpg$|^clips\/[mah]\/[A-Za-z0-9_-]+\.webp$|^clips\/x\/[a-z0-9-]+\/(?:[am]\/)?[A-Za-z0-9_-]+\.(?:jpg|mp4|mp3|woff2)$/;      // clips/x/<page>/: the media of one of his own pages
const CACHE = 'public, max-age=31536000, immutable';

export default {
  async fetch(request, env, ctx) {
    const method = request.method;
    if (method !== 'GET' && method !== 'HEAD') {
      return new Response('method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    const url = new URL(request.url);
    const key = decodeURIComponent(url.pathname.slice(1));
    if (!OK.test(key)) return new Response('not found', { status: 404 });

    const ranged = request.headers.has('range');
    const cache = caches.default;
    const cacheKey = new Request(url.origin + url.pathname, { method: 'GET' });

    // Whole-file requests: try the edge cache first (it also answers If-None-Match with 304 by itself).
    if (!ranged) {
      const hit = await cache.match(new Request(cacheKey.url, { headers: request.headers }));
      if (hit) {
        const h = new Headers(hit.headers); h.set('x-chocho-cache', 'HIT');
        return new Response(method === 'HEAD' ? null : hit.body, { status: hit.status, headers: h });
      }
    }

    const obj = await env.MEDIA.get(key, { range: ranged ? request.headers : undefined, onlyIf: request.headers });
    if (obj === null) return new Response('not found', { status: 404 });

    const headers = new Headers();
    obj.writeHttpMetadata(headers);
    if (!headers.has('content-type')) headers.set('content-type', key.endsWith('.webp') ? 'image/webp' : 'image/jpeg');
    headers.set('cache-control', CACHE);
    headers.set('etag', obj.httpEtag);
    headers.set('accept-ranges', 'bytes');
    headers.set('access-control-allow-origin', '*');
    headers.set('x-chocho-cache', 'MISS');

    // onlyIf matched (If-None-Match / If-Modified-Since): R2 returns the object without a body.
    if (!('body' in obj)) return new Response(null, { status: 304, headers });

    if (ranged && obj.range) {
      const r = obj.range;
      const suffix = typeof r.suffix === 'number';
      const start = suffix ? obj.size - r.suffix : (typeof r.offset === 'number' ? r.offset : 0);
      const len = suffix ? r.suffix : (typeof r.length === 'number' ? r.length : obj.size - start);
      headers.set('content-range', `bytes ${start}-${start + len - 1}/${obj.size}`);
      headers.set('content-length', String(len));
      return new Response(method === 'HEAD' ? null : obj.body, { status: 206, headers });
    }

    headers.set('content-length', String(obj.size));
    if (method === 'HEAD') {
      obj.body.cancel();
      return new Response(null, { status: 200, headers });
    }
    const [forClient, forCache] = obj.body.tee();
    ctx.waitUntil(cache.put(cacheKey, new Response(forCache, { status: 200, headers })));
    return new Response(forClient, { status: 200, headers });
  },
};
