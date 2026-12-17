CREATE TABLE IF NOT EXISTS score_distribution (
 exam_id TEXT NOT NULL,
 score INTEGER NOT NULL CHECK(score >= 0),
 count INTEGER NOT NULL CHECK(count >= 0),
 PRIMARY KEY (exam_id,score)
) WITHOUT ROWID;
