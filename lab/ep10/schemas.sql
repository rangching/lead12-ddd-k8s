-- 可以重複執行：先清掉上次的練習
DROP SCHEMA IF EXISTS community, followup, reporting CASCADE;
DROP ROLE IF EXISTS dashboard_ro;

CREATE SCHEMA community;
CREATE SCHEMA followup;
CREATE SCHEMA reporting;

-- 儀表板帳號只看得到管考，碰不到收案卡
-- 正式環境要另外設定密碼或憑證，不要寫進這個檔案
CREATE ROLE dashboard_ro LOGIN;
GRANT USAGE ON SCHEMA reporting TO dashboard_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA reporting TO dashboard_ro;

-- 上一行只管已經建好的表，之後新建的也要給（由建表的帳號執行）
ALTER DEFAULT PRIVILEGES IN SCHEMA reporting
  GRANT SELECT ON TABLES TO dashboard_ro;
