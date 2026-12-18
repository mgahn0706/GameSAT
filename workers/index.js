import keys from './scores.generated.json' with { type: 'json' };
import { grade } from '../features/statistics/score.ts';

const importPath = '/imports/google-forms';
const maxBatch = 250;
const insert = `INSERT INTO exam_aggregates(exam_id,source,total,histogram,wrong_counts)
  VALUES (?, ?, ?, ?, ?) ON CONFLICT(exam_id,source) DO UPDATE SET `;
const replaceSnapshot = insert + `
  total=excluded.total, histogram=excluded.histogram, wrong_counts=excluded.wrong_counts`;
// Both arrays have a fixed shape for a given exam. Update them under the same SQLite write lock.
const increment = insert + `
  total=total+1,
  histogram=json_set(histogram, ?, json_extract(histogram, ?)+1),
  wrong_counts=(SELECT json_group_array(value + json_extract(exam_aggregates.wrong_counts, '$[' || key || ']'))
                FROM json_each(excluded.wrong_counts))`;

async function authenticated(request, secret) {
  if (!secret || secret.length < 32) return false;
  const token = request.headers.get('Authorization') || '';
  const digest = value => crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  const [got, expected] = await Promise.all([digest(token), digest('Bearer ' + secret)]);
  const reference = new Uint8Array(expected);
  return new Uint8Array(got).reduce((diff, byte, i) => diff | (byte ^ reference[i]), 0) === 0;
}

function tally(exam, rows) {
  const max = exam.points.reduce((sum, n) => sum + n, 0);
  const histogram = Array(max + 1).fill(0);
  const wrong = exam.points.map(() => 0);
  for (const answers of rows) {
    if (!Array.isArray(answers) || answers.length !== wrong.length ||
        !answers.every(n => Number.isInteger(n) && n >= 0 && n <= 5)) return null;
    const { checks, score } = grade(exam, answers);
    histogram[score]++;
    checks.forEach((ok, i) => { if (!ok) wrong[i]++; });
  }
  return { total: rows.length, histogram, wrong };
}

function validSnapshot(exam, { total, histogram, wrong }) {
  const max = exam.points.reduce((sum, n) => sum + n, 0);
  const counts = (a, size) => Array.isArray(a) && a.length === size &&
    a.every(n => Number.isInteger(n) && n >= 0 && n <= total);
  if (!Number.isInteger(total) || total < 0 || total > 10000000 ||
      !counts(histogram, max + 1) || !counts(wrong, exam.points.length) ||
      histogram.reduce((sum, n) => sum + n, 0) !== total ||
      wrong.some((n, i) => n && exam.answers[i] === 'all')) return false;
  const earned = histogram.reduce((sum, n, score) => sum + n * score, 0);
  const lost = wrong.reduce((sum, n, i) => sum + n * exam.points[i], 0);
  return earned + lost === total * max;
}

async function submit(request, env, websiteId, headers, preview = false) {
  const fail = (status, error) => Response.json({ error }, { status, headers });
  if (!websiteId && !(await authenticated(request, env.FORMS_SECRET))) return fail(401, 'unauthorized');
  if (websiteId) {
    const key = request.headers.get('CF-Connecting-IP') || 'local';
    if (!(await env.SUBMIT_LIMIT.limit({ key })).success) return fail(429, 'rate_limited');
  }
  const limit = preview ? 32768 : 4096;
  if (Number(request.headers.get('content-length')) > limit) return fail(413, 'payload_too_large');
  const reader = request.body?.getReader();
  if (!reader) return fail(400, 'missing_body');
  const bytes = new Uint8Array(limit);
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (size + value.length > limit) {
      await reader.cancel();
      return fail(413, 'payload_too_large');
    }
    bytes.set(value, size);
    size += value.length;
  }
  let data;
  try {
    data = JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)));
  } catch {
    return fail(400, 'invalid_json');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail(400, 'invalid_body');
  const id = websiteId || data.examId;
  if (typeof id !== 'string' || !Object.hasOwn(keys, id)) return fail(400, 'unknown_exam');
  const exam = keys[id];
  const fields = websiteId ? ['answers'] : preview ? ['examId', 'rows'] : ['examId', 'total', 'histogram', 'wrong'];
  if (Object.keys(data).some(k => !fields.includes(k))) return fail(400, 'unexpected_field');
  if (preview) {
    if (!Array.isArray(data.rows) || data.rows.length > maxBatch) return fail(400, 'invalid_batch_size');
    const result = tally(exam, data.rows);
    return result ? Response.json(result, { headers }) : fail(400, 'invalid_answers');
  }
  const values = websiteId ? tally(exam, [data.answers]) : data;
  if (!values) return fail(400, 'invalid_answers');
  if (!websiteId && !validSnapshot(exam, values)) return fail(400, 'invalid_snapshot');
  const { total, histogram, wrong } = values;
  const args = [id, websiteId ? 'website' : 'google_form', total, JSON.stringify(histogram), JSON.stringify(wrong)];
  if (websiteId) {
    const path = '$[' + histogram.indexOf(1) + ']';
    args.push(path, path);
  }
  try {
    await env.DB.prepare(websiteId ? increment : replaceSnapshot).bind(...args).run();
    return Response.json({ ok: true }, { headers });
  } catch {
    return fail(503, 'storage_unavailable');
  }
}

async function statistics(env, questions) {
  const sql = questions ? `
    SELECT exam_id, question, SUM(wrong) AS wrong, SUM(total) AS total FROM (
      SELECT exam_id, question, wrong, total FROM question_stats
      UNION ALL
      SELECT exam_id, j.key, j.value, total FROM exam_aggregates, json_each(wrong_counts) AS j
      WHERE total > 0
    ) GROUP BY exam_id, question` : `
    SELECT exam_id, score, SUM(count) AS count FROM (
      SELECT exam_id, score, count FROM score_distribution
      UNION ALL
      SELECT exam_id, j.key, j.value FROM exam_aggregates, json_each(histogram) AS j
      WHERE j.value > 0
    ) GROUP BY exam_id, score`;
  const { results } = await env.DB.prepare(sql).all();
  const stats = {};
  for (const { exam_id, question, wrong, total, score, count } of results) {
    if (!Object.hasOwn(keys, exam_id)) continue;
    if (questions) (stats[exam_id] ??= [])[question] = { wrong, total };
    else (stats[exam_id] ??= {})[score] = count;
  }
  return stats;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const headers = { 'Cache-Control': 'no-store' };
    if (path === importPath || path === importPath + '/grade') {
      if (request.method !== 'POST') return new Response(null, { status: 405 });
      return submit(request, env, null, headers, path !== importPath);
    }
    const origin = request.headers.get('Origin');
    if (!origin || !env.ORIGINS.split(',').map(s => s.trim()).includes(origin)) {
      return new Response(null, { status: 403 });
    }
    headers['Access-Control-Allow-Origin'] = origin;
    headers.Vary = 'Origin';
    if (request.method === 'GET' && (path === '/stats' || path === '/questions')) {
      const key = new Request(url.origin + path + '?v=3&origin=' + encodeURIComponent(origin));
      const cached = await caches.default.match(key);
      if (cached) return cached;
      try {
        const response = Response.json(await statistics(env, path === '/questions'), {
          headers: { ...headers, 'Cache-Control': 'public,max-age=300' },
        });
        ctx.waitUntil(caches.default.put(key, response.clone()));
        return response;
      } catch {
        return Response.json({ error: 'storage_unavailable' }, { status: 503, headers });
      }
    }
    const id = path.match(/^\/scores\/([a-z0-9-]+)$/)?.[1];
    if (request.method === 'POST' && id) return submit(request, env, id, headers);
    return new Response(null, { status: 404, headers });
  },
};
