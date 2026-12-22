-- 可以重複執行：每次都從空的表開始
DROP TABLE IF EXISTS enrollments, outbox, processed_messages, kpi;

CREATE TABLE enrollments (
  case_id      text PRIMARY KEY,
  person_token text NOT NULL,
  program      text NOT NULL,
  plan_year    integer NOT NULL,
  CONSTRAINT one_case_per_year UNIQUE (person_token, program, plan_year)
);
CREATE TABLE outbox (
  position bigserial PRIMARY KEY,
  event_id uuid UNIQUE NOT NULL,
  key      text NOT NULL,
  body     text NOT NULL,
  sent_at  timestamptz
);
CREATE TABLE processed_messages (
  consumer text NOT NULL,
  event_id uuid NOT NULL,
  PRIMARY KEY (consumer, event_id)
);
CREATE TABLE kpi (valid_cases integer NOT NULL);
INSERT INTO kpi VALUES (0);
