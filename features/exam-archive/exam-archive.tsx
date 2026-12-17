import { archiveUrl, exams } from './catalog';
export function ArchiveLinks() {
  return (
    <details className="my-8">
      <summary className="font-bold cursor-pointer">이전 기출문제 원본</summary>
      {exams.map(({ subject, year }) => (
        <div key={subject + year} className="flex flex-wrap gap-3 py-3 border-b text-sm">
          <strong className="mr-auto">
            {year} {subject}
          </strong>
          {year === 2021 && subject === '포켓몬스터' ? (
            <a href="/exams/pokemon-2021/paper.pdf">PDF</a>
          ) : (
            [1, 2, 3, 4].map((n) => (
              <a
                className="text-primary"
                key={n}
                href={
                  archiveUrl + '/' + encodeURIComponent(subject) + '/' + year + '-' + n + '.jpg'
                }
              >
                {n}쪽
              </a>
            ))
          )}
        </div>
      ))}
    </details>
  );
}
