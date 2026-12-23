-- 可以重複執行：每次都從空的表開始
DROP TABLE IF EXISTS enrollment_events;

CREATE TABLE enrollment_events (
  position     bigserial PRIMARY KEY,
  stream_id    text    NOT NULL,   -- 哪一筆個案
  version      integer NOT NULL,   -- 這一筆的第幾個事件
  type         text    NOT NULL,
  person_token text    NOT NULL,
  occurred_on  date    NOT NULL,
  UNIQUE (stream_id, version)      -- 兩個人同時寫第 2 版，只有一個會成功
);

-- 只能往後加，不能改、不能刪，也不能整張清空
-- 表的擁有者仍可停用觸發器，正式環境要用另一個帳號寫入
CREATE OR REPLACE FUNCTION append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '事件只能往後加，不能改、不能刪';
END $$;
CREATE TRIGGER append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON enrollment_events
  FOR EACH STATEMENT EXECUTE FUNCTION append_only();

INSERT INTO enrollment_events (stream_id, version, type, person_token, occurred_on) VALUES
  ('S-01', 1, 'EnrollmentConfirmed', 'P-01', '2027-01-16'),
  ('S-02', 1, 'EnrollmentConfirmed', 'P-02', '2027-01-18'),
  ('S-05', 1, 'EnrollmentConfirmed', 'P-05', '2027-02-20'),
  ('S-06', 1, 'EnrollmentConfirmed', 'P-06', '2027-02-22'),
  ('S-08', 1, 'EnrollmentConfirmed', 'P-08', '2027-03-13'),
  ('S-05', 2, 'CaseClosed',          'P-05', '2027-03-25'),
  ('S-09', 1, 'EnrollmentConfirmed', 'P-08', '2027-03-27'),
  ('S-12', 1, 'EnrollmentConfirmed', 'P-10', '2027-04-06');
