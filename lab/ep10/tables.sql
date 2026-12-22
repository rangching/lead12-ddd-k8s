CREATE TABLE followup.enrollment_card (case_id text PRIMARY KEY, person_token text NOT NULL);
INSERT INTO followup.enrollment_card VALUES ('C-017', 'P-08');

CREATE TABLE reporting.kpi_quarter (quarter text PRIMARY KEY, valid_cases integer NOT NULL);
INSERT INTO reporting.kpi_quarter VALUES ('2027Q1', 5);
