SELECT count(*)                     AS cards,   -- 6 張收案卡
       count(DISTINCT person_token) AS people   -- 5 人
FROM   enrollment_events
WHERE  type = 'EnrollmentConfirmed'
AND    occurred_on <= '2027-03-31';
