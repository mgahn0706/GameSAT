-- Also works on the original score-only database and on an empty D1.
CREATE TABLE IF NOT EXISTS score_distribution (
  exam_id TEXT NOT NULL,
  score INTEGER NOT NULL CHECK(score >= 0),
  count INTEGER NOT NULL CHECK(count >= 0),
  PRIMARY KEY (exam_id, score)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS question_stats (
  exam_id TEXT NOT NULL,
  question INTEGER NOT NULL CHECK(question >= 0),
  wrong INTEGER NOT NULL CHECK(wrong >= 0 AND wrong <= total),
  total INTEGER NOT NULL CHECK(total > 0),
  PRIMARY KEY (exam_id, question)
) WITHOUT ROWID;

-- Existing histograms and question_stats are a read-only baseline.
CREATE TABLE IF NOT EXISTS exam_aggregates (
  exam_id TEXT NOT NULL,
  source TEXT NOT NULL CHECK(source IN ('website', 'google_form')),
  total INTEGER NOT NULL CHECK(typeof(total) = 'integer' AND total >= 0),
  histogram TEXT NOT NULL CHECK(json_type(histogram) = 'array'),
  wrong_counts TEXT NOT NULL CHECK(json_type(wrong_counts) = 'array'),
  PRIMARY KEY (exam_id, source)
) WITHOUT ROWID;
