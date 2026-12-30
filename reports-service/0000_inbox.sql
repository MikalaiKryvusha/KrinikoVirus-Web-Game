CREATE TABLE inbox (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt TEXT NOT NULL UNIQUE,
  received INTEGER NOT NULL,
  payload TEXT
);
--> statement-breakpoint
CREATE INDEX inbox_time ON inbox(received);
