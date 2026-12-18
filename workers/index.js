import scores from './scores.generated.json';
export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin');
    if (!env.ORIGINS.split(',').includes(origin)) return new Response(null, { status: 403 });
    const headers = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
    const url = new URL(request.url);
    const questions = url.pathname === '/questions';
    if (request.method === 'GET' && (questions || url.pathname === '/stats')) {
      const cacheKey = new Request(url.origin + url.pathname + '?origin=' + encodeURIComponent(origin));
      const cached = await caches.default.match(cacheKey);
      if (cached) return cached;
      const stats = {};
      if (questions) {
        const { results } = await env.DB.prepare(
          'SELECT exam_id,question,wrong,total FROM question_stats',
        ).all();
        for (const { exam_id, question, wrong, total } of results) {
          if (Object.hasOwn(scores, exam_id)) (stats[exam_id] ??= [])[question] = { wrong, total };
        }
      } else {
        const { results } = await env.DB.prepare(
          'SELECT exam_id,score,count FROM score_distribution',
        ).all();
        for (const { exam_id, score, count } of results) {
          if (Object.hasOwn(scores, exam_id)) (stats[exam_id] ??= {})[score] = count;
        }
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
    const { possible, points, required } = scores[id];
    const invalid = () => new Response(null, { status: 400, headers });
    const length = Number(request.headers.get('content-length'));
    if (!length || length > Math.max(4, points.length + 1)) return invalid();
    const body = await request.text();
    const recordScore = env.DB.prepare(
      'INSERT INTO score_distribution VALUES (?, ?, 1) ON CONFLICT(exam_id,score) DO UPDATE SET count=count+1',
    );
    if (body.startsWith('q')) {
      const checks = body.slice(1);
      if (checks.length !== points.length || /[^01]/.test(checks) ||
          required.some((i) => checks[i] !== '1')) return invalid();
      const score = points.reduce((sum, value, i) => sum + (checks[i] === '1' ? value : 0), 0);
      const wrong = Array.from(checks, (bit) => bit === '0' ? 1 : 0);
      await env.DB.batch([
        recordScore.bind(id, score),
        env.DB.prepare(`
          INSERT INTO question_stats (exam_id, question, wrong, total)
          SELECT ?, key, value, 1 FROM json_each(?) WHERE true
          ON CONFLICT(exam_id, question) DO UPDATE SET wrong=wrong+excluded.wrong, total=total+1
        `).bind(id, JSON.stringify(wrong)),
      ]);
    } else {
      // Older clients only send a total score.
      if (!/^\d{1,4}$/.test(body) || !possible.includes(Number(body))) return invalid();
      await recordScore.bind(id, Number(body)).run();
    }
    return new Response(null, { status: 204, headers });
  },
};
