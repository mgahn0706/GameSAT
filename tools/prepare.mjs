import { readFileSync, writeFileSync, existsSync, readdirSync, copyFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const exams = [];
const listings = [];
const scores = {};
const categories = { game: '게임', music: '음악', film: '영화' };
const folders = (path) =>
  readdirSync(path, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
const examPaths = folders('content').flatMap((category) =>
  folders('content/' + category).flatMap((subject) =>
    folders('content/' + category + '/' + subject).map((year) => [category, subject, year]),
  ),
);
copyFileSync(
  'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs',
  'public/pdf.worker.min.mjs',
);
for (const [category, subject, year] of examPaths) {
  const path = [category, subject, year].join('/');
  const dir = 'content/' + path;
  const id = subject + '-' + year;
  if (!existsSync(dir + '/exam.json')) continue;
  const exam = read(dir + '/exam.json');
  if (
    exam.category !== categories[category] ||
    String(exam.year) !== year ||
    !/^\d{4}$/.test(year) ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(subject)
  ) {
    throw Error(path + ' 시험 폴더 구성 오류');
  }
  const assetPath = '/exams/' + path;
  const preview = exam.published ? assetPath + '/thumbnail.webp' : assetPath + '/thumbnail.jpg';
  listings.push({
    id,
    category: exam.category,
    subject: exam.subject,
    year: exam.year,
    title: exam.title,
    href: exam.published ? '/exams/' + id : undefined,
    preview: existsSync('public' + preview) ? preview : undefined,
  });
  if (!exam.published) continue;
  const { answers, points, minutes, max, cuts } = exam;
  const valid = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
  if (
    !answers.length ||
    answers.length !== points.length ||
    !answers.every(
      (a) => a === 'all' || valid(a) || (Array.isArray(a) && a.length && a.every(valid)),
    ) ||
    !points.every((p) => Number.isInteger(p) && p > 0) ||
    points.reduce((a, b) => a + b, 0) !== max ||
    !Number.isInteger(minutes) ||
    minutes <= 0 ||
    !exam.title ||
    !exam.year ||
    !exam.category ||
    !exam.subject ||
    (cuts &&
      (cuts.length !== 8 ||
        cuts.some((x, i) => !Number.isInteger(x) || x < 0 || x > max || x > cuts[i - 1])))
  )
    throw Error(id + ' 시험 설정 오류');
  for (const file of ['paper.pdf', 'thumbnail.webp']) {
    if (!existsSync('public' + assetPath + '/' + file)) {
      throw Error(assetPath + '/' + file + ' 시험 파일 누락');
    }
  }
  const pdf = await getDocument('public' + assetPath + '/paper.pdf').promise;
  const regions = existsSync(dir + '/regions.json') ? read(dir + '/regions.json') : [];
  if (
    regions.length &&
    (regions.length !== answers.length ||
      regions.some(
        ([page, x, y, w, h]) =>
          !Number.isInteger(page) ||
          page < 1 ||
          page > pdf.numPages ||
          ![x, y, w, h].every(Number.isFinite) ||
          x < 0 ||
          y < 0 ||
          w <= 0 ||
          h <= 0 ||
          x + w > 1 ||
          y + h > 1,
      ))
  )
    throw Error(id + ' 문항 위치 오류');
  await pdf.destroy();
  exams.push({ ...exam, id, assetPath, regions });
  let possible = new Set([0]);
  points.forEach((p, i) => {
    const added = [...possible].map((x) => x + p);
    possible = new Set(answers[i] === 'all' ? added : [...possible, ...added]);
  });
  scores[id] = {
    possible: [...possible],
    points,
    required: answers.flatMap((answer, i) => answer === 'all' ? [i] : []),
  };
}
writeFileSync('features/catalog.generated.json', JSON.stringify(exams));
writeFileSync('features/listings.generated.json', JSON.stringify(listings));
writeFileSync('workers/scores.generated.json', JSON.stringify(scores));
