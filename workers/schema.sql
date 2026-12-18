-- Legacy baseline. For new and existing D1 databases use wrangler d1 migrations apply.
CREATE TABLE IF NOT EXISTS score_distribution (
 exam_id TEXT NOT NULL,
 score INTEGER NOT NULL CHECK(score >= 0),
 count INTEGER NOT NULL CHECK(count >= 0),
 PRIMARY KEY (exam_id,score)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS question_stats (
 exam_id TEXT NOT NULL,
 question INTEGER NOT NULL CHECK(question >= 0),
 wrong INTEGER NOT NULL CHECK(wrong >= 0 AND wrong <= total),
 total INTEGER NOT NULL CHECK(total > 0),
 PRIMARY KEY (exam_id,question)
) WITHOUT ROWID;
