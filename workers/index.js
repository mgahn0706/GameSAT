import scores from './scores.generated.json';
export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin');
    if (!env.ORIGINS.split(',').includes(origin)) return new Response(null, { status: 403 });
    const headers = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/stats') {
      const cacheKey = new Request(url.origin + '/stats?origin=' + encodeURIComponent(origin));
      const cached = await caches.default.match(cacheKey);
      if (cached) return cached;
      const { results } = await env.DB.prepare(
        'SELECT exam_id,score,count FROM score_distribution',
      ).all();
      const stats = {};
      for (const { exam_id, score, count } of results) {
        if (Object.hasOwn(scores, exam_id)) (stats[exam_id] ??= {})[score] = count;
      }
      const response = Response.json(stats, {
        headers: { ...headers, 'Cache-Control': 'public,max-age=300' },
      });
      ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
      return response;
    }
    const id = url.pathname.match(/^\/scores\/([a-z0-9-]+)$/)?.[1];
    if (request.method !== 'POST' || !Object.hasOwn(scores, id))
      return new Response(null, { status: 404, headers });
    if (!/^[1-4]$/.test(request.headers.get('content-length') || ''))
      return new Response(null, { status: 400, headers });
    const body = await request.text();
    if (!/^\d+$/.test(body) || !scores[id].includes(Number(body)))
      return new Response(null, { status: 400, headers });
    await env.DB.prepare(
      'INSERT INTO score_distribution VALUES (?, ?, 1) ON CONFLICT(exam_id,score) DO UPDATE SET count=count+1',
    )
      .bind(id, Number(body))
      .run();
    return new Response(null, { status: 204, headers });
  },
};
