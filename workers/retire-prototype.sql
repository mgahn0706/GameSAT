-- Only for DBs that ran the unreleased 0001_submissions prototype.
-- Apply 0002 first, with the old writer stopped. Run once before new imports.
-- Preserve its Google portion separately so a full refresh can replace it.
WITH RECURSIVE
  bins(n) AS (SELECT 0 UNION ALL SELECT n+1 FROM bins WHERE n < (SELECT MAX(score) FROM submissions)),
  forms AS (SELECT exam_id, score, COUNT(*) AS amount FROM submissions WHERE source='google_form' GROUP BY exam_id,score),
  wrong AS (
    SELECT exam_id, j.key AS q, SUM(j.value) AS misses
    FROM submissions, json_each(wrong_flags) j WHERE source='google_form' GROUP BY exam_id,j.key
  )
INSERT INTO exam_aggregates(exam_id,source,total,histogram,wrong_counts)
SELECT f.exam_id, 'google_form', SUM(f.amount),
  (SELECT json_group_array(COALESCE(amount,0)) FROM bins LEFT JOIN forms ON exam_id=f.exam_id AND score=n),
  (SELECT json_group_array(misses) FROM (SELECT misses FROM wrong WHERE exam_id=f.exam_id ORDER BY q))
FROM forms f GROUP BY f.exam_id;

UPDATE score_distribution AS d SET count = count - COALESCE(
  (SELECT json_extract(histogram, '$[' || d.score || ']') FROM exam_aggregates
   WHERE source='google_form' AND exam_id=d.exam_id), 0);
DELETE FROM score_distribution WHERE count=0;

INSERT INTO question_stats(exam_id, question, wrong, total)
SELECT exam_id, j.key, SUM(j.value), COUNT(*)
FROM submissions, json_each(wrong_flags) j WHERE source='website'
GROUP BY exam_id,j.key
ON CONFLICT(exam_id,question) DO UPDATE SET
  wrong=question_stats.wrong+excluded.wrong, total=question_stats.total+excluded.total;

-- Dropping the table also removes its triggers and indexes.
DROP TABLE submissions;
DROP TABLE question_totals;
