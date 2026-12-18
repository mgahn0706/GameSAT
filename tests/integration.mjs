import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import vm from 'node:vm';
import worker from '../workers/index.js';
import { grade, summarize } from '../features/statistics/score.ts';
import keys from '../workers/scores.generated.json' with { type: 'json' };

const migration = readFileSync('workers/migrations/0002_aggregates.sql', 'utf8');
const script = readFileSync('integrations/google-forms/Code.gs', 'utf8');
const origin = 'https://site.example';
const secret = crypto.randomUUID();
const auth = { Authorization: 'Bearer ' + secret };
const path = '/imports/google-forms';
const examId = 'pokemon-2027';
const exam = keys[examId];
const website = '/scores/' + examId;
function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync('workers/schema.sql', 'utf8'));
  db.exec(migration);
  db.exec(migration);
  const cache = new Map();
  globalThis.caches = { default: {
    match: key => cache.get(key.url)?.clone(),
    put: (key, response) => cache.set(key.url, response),
  }};
  const DB = {
    prepare(sql) {
      const query = db.prepare(sql);
      return {
        all: () => ({ results: query.all() }),
        bind: (...args) => ({ run: () => query.run(...args) }),
      };
    },
  };
  const limiter = { limit: () => ({ success: true }) };
  const call = (url, payload, headers = auth) => worker.fetch(
    new Request('https://worker.example' + url, {
      method: payload === undefined ? 'GET' : 'POST', headers,
      body: payload === undefined ? undefined : JSON.stringify(payload),
    }),
    { DB, SUBMIT_LIMIT: limiter, ORIGINS: origin, FORMS_SECRET: secret }, { waitUntil() {} },
  );
  return { db, call, limiter, cache, read: async url => (await call(url, undefined, { origin })).json() };
}

test('shared grading handles multiple answers, blank and all-credit questions', () => {
  assert.deepEqual(grade({ answers: [[2, 4], 'all', 2], points: [3, 2, 2] }, [4, 0, 0]),
    { checks: [true, true, false], score: 5 });
});

test('existing percentile thresholds, ties, median and fixed cutoffs', () => {
  const result = summarize(exam, { 0: 10, 20: 10, 50: 10 }, 20);
  assert.equal(result.percentile, '50.0');
  assert.equal(result.rank, 11);
  assert.equal(result.median, 20);
  assert.deepEqual(result.cuts, [50, 50, 50, 20, 20, 0, 0, 0]);
  assert.equal(summarize(exam, {}).median, null);
  assert.deepEqual(summarize({ cuts: [45] }, { 0: 1 }).cuts, [45]);
});

function spreadsheet() {
  const props = new Map();
  const p = {
    getProperty: k => props.get(k), setProperty: (k,v) => props.set(k,v),
    getKeys: () => [...props.keys()], deleteProperty: k => props.delete(k),
  };
  p.setProperty('API_URL', 'https://worker.example' + path);
  p.setProperty('FORMS_SECRET', secret);
  p.setProperty('EXAMS_JSON', JSON.stringify({ Responses: { examId, firstColumn: 3 } }));
  const rows = [
    ['time', 'email', ...exam.answers.map((_, i) => 'Q'+i)],
    ...Array.from({ length: 23 }, () => [new Date(), 'private@example.org', ...exam.answers]),
  ];
  const sheet = {
    getSheetId: () => 1, getName: () => 'Responses', getLastRow: () => rows.length,
    getLastColumn: () => rows[0].length, getMaxColumns: () => 50,
    getRange(r, c, n, w) {
      return {
        getSheet: () => sheet, getRow: () => r,
        getValues: () => rows.slice(r-1,r-1+n).map(a => Array.from({length:w},(_,i)=>a[c-1+i] ?? '')),
        setValues: values => values.forEach((v,i)=>v.forEach((x,j)=>{rows[r-1+i][c-1+j]=x;})),
      };
    },
  };
  const book = { getSheetByName: () => sheet, getId: () => 'book' };
  const timers = new Set();
  const sent = [];
  const codes = [];
  const context = vm.createContext({
    Date, PropertiesService: { getScriptProperties: () => p },
    SpreadsheetApp: { openById: () => book, getActiveSpreadsheet: () => book, flush() {} },
    Utilities: { getUuid: () => crypto.randomUUID() },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ScriptApp: {
      getProjectTriggers: () => [...timers], deleteTrigger: t => timers.delete(t),
      newTrigger: name => {
        const t = { getHandlerFunction: () => name, create: () => timers.add(t) };
        for (const key of ['forSpreadsheet','onFormSubmit','timeBased','after']) t[key] = () => t;
        return t;
      },
    },
    UrlFetchApp: { fetch(url, opts) {
      assert.equal(opts.headers.Authorization, auth.Authorization);
      assert.equal(opts.followRedirects, false);
      assert(!opts.payload.includes('private'));
      const body = JSON.parse(opts.payload);
      sent.push({ url, body });
      const code = codes.shift() || 200;
      if (code === -1) throw Error('lost response');
      const result = url.endsWith('/grade') ? {
        total: body.rows.length, histogram: Array(50).fill(0).concat(body.rows.length),
        wrong: Array(20).fill(0),
      } : { ok: true };
      return { getResponseCode: () => code, getContentText: () => JSON.stringify(result) };
    }},
  });
  vm.runInContext(script, context);
  function advance() {
    for (const [k,v] of props) if (k.startsWith('GS_SYNC_')) {
      props.set(k, JSON.stringify({ ...JSON.parse(v), due: 1 }));
    }
    context.continueSync();
  }
  return { context, rows, sheet, timers, codes, sent, advance, props };
}

const full = exam.answers;
const blank = full.map(() => 0);
const batch = rows => ({ examId, rows });
const web = answers => ({ answers });

test('bounded authenticated imports, invalid answers, impossible snapshots, web rate limit', async () => {
  const { call, db, limiter } = fixture();
  assert.equal((await call(path, {}, {})).status, 401);
  assert.equal((await call(path+'/grade', {}, { origin })).status, 401);
  assert.equal((await call(website, web(full), {})).status, 403);
  for (const invalid of [[], Array(20).fill(6), Array(20).fill(0.5), Array(20).fill('1')]) {
    assert.equal((await call(website, web(invalid), { origin })).status, 400);
    assert.equal((await call(path+'/grade', batch([full,invalid]))).status, 400);
  }
  assert.equal((await call(path+'/grade', batch(Array(251).fill(full)))).status, 400);
  assert.equal((await call(path, 'x'.repeat(5000))).status, 413);
  assert.equal((await call(path, {examId:'__proto__'})).status, 400);
  assert.equal((await call(website, { answers: full, score: 50 }, {origin})).status, 400);
  const valid = {examId, ...await (await call(path+'/grade', batch([full]))).json()};
  for (const patch of [{wrong:[]},{wrong:Array(20).fill(1)},{total:2},{total:-1},{histogram:[1]},{email:'private'}]) {
    assert.equal((await call(path, {...valid,...patch})).status,400);
  }
  limiter.limit = () => ({success:false});
  assert.equal((await call(website, web(full), { origin })).status, 429);
  assert.equal(db.prepare('SELECT count(*) AS n FROM exam_aggregates').get().n, 0);
});

test('repeated attempts increment, complete snapshots replace only Google, cache and legacy counts survive', async () => {
  const { call, db, read, cache } = fixture();
  db.exec(`INSERT INTO score_distribution VALUES ('pokemon-2027',40,1);
           INSERT INTO question_stats VALUES ('pokemon-2027',0,1,1)`);
  const replace = async rows => {
    const part = await (await call(path+'/grade', batch(rows))).json();
    assert.equal((await call(path,{examId,...part})).status,200);
    cache.clear();
  };
  for (let i=0;i<2;i++) assert.equal((await call(website,web(full),{origin})).status,200);
  await replace([blank,blank]);
  await replace([blank,blank]);
  assert.deepEqual((await read('/stats'))[examId],{0:2,40:1,50:2});
  assert.deepEqual((await read('/questions'))[examId][0],{wrong:3,total:5});
  const missed = full.slice(); missed[0] = 0;
  await replace([missed]);
  assert.deepEqual((await read('/stats'))[examId],{40:1,48:1,50:2});
  assert.deepEqual((await read('/questions'))[examId][1],{wrong:0,total:3});
  assert.equal((await call(path,{examId,total:-1})).status,400);
  cache.clear();
  assert.deepEqual((await read('/stats'))[examId],{40:1,48:1,50:2});
  await replace([]);
  assert.deepEqual((await read('/stats'))[examId],{40:1,50:2});
  assert.equal(db.prepare('SELECT count(*) AS n FROM exam_aggregates').get().n,2);
  assert.deepEqual(db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(r=>r.name),
    ['exam_aggregates','question_stats','score_distribution']);
  db.close();
  assert.deepEqual((await read('/stats?bypass=1'))[examId], {40:1,50:2});
});

test('Apps Script coalesces bursts, aggregates all chunks, retries whole snapshot and never writes rows', async () => {
  const { context, rows, sheet, timers, codes, sent, advance } = spreadsheet();
  for (let i=0; i<230; i++) rows.push(rows[1].slice());
  const original = structuredClone(rows);
  context.install(); context.install();
  for (let i=0; i<3; i++) context.forwardResponse({range:sheet.getRange(2,1,1,22)});
  assert.equal(timers.size,2);
  assert.equal(sent.length,0);
  codes.push(200,503);
  advance();
  assert(sent.every(req => req.url.endsWith('/grade')));
  codes.push(200,200,-1);
  advance(); advance();
  assert.equal(timers.size,1);
  context.importHistory();
  assert.deepEqual(rows,original);
  const {call, read} = fixture();
  const snapshots = sent.filter(req=>req.url.endsWith(path));
  assert.equal(snapshots.length,3);
  for (const {body} of snapshots) {
    assert.equal(body.total,253);
    assert.equal((await call(path,body)).status,200);
  }
  assert.deepEqual((await read('/stats'))[examId],{50:253});
  rows[1][2]='invalid';
  context.importHistory();
  assert.equal(sent.filter(req=>req.url.endsWith(path)).length,3);
});

test('Apps Script maps custom headings, blank and circled choices without identifiers', () => {
  const { context } = spreadsheet();
  const config = { examId, timestamp:'time', columns:['x', 3, 'blank', 'custom'], byQuestion:{4:{red:3}} };
  const map = context.mapping_(['time','x','y','blank','custom'],config);
  assert.deepEqual([...context.answers_([new Date(),'②','5번','','red'], map,config)], [2,5,0,3]);
  assert.throws(()=>context.mapping_(['time','x','x','blank','custom'],config));
});

test('website sends each attempt once, including after an ambiguous response', async t => {
  const { call, read } = fixture();
  const url = process.env.NEXT_PUBLIC_STATS_URL;
  process.env.NEXT_PUBLIC_STATS_URL = 'https://worker.example';
  t.after(() => {
    if (url === undefined) delete process.env.NEXT_PUBLIC_STATS_URL;
    else process.env.NEXT_PUBLIC_STATS_URL = url;
  });
  const { submitScore } = await import('../features/statistics/client.ts');
  let attempts = 0;
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    const body = JSON.parse(options.body);
    assert.deepEqual(body, { answers: full });
    const res = await call(new URL(input).pathname, body, { origin });
    if (++attempts === 1) throw Error('lost response');
    return res;
  });
  assert.match(await submitScore(examId,full),/확인할 수 없습니다/);
  assert.match(await submitScore(examId,full),/집계 완료/);
  assert.equal(attempts,2);
  assert.deepEqual((await read('/stats'))[examId],{50:2});
});
