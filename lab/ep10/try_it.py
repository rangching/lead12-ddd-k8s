"""換成儀表板的帳號，看它讀得到什麼、讀不到什麼。"""
from pathlib import Path

import psycopg

here = Path(__file__).parent
with psycopg.connect("postgresql://lab:lab-only@127.0.0.1:55432/lab", autocommit=True) as db:
    for name in ("schemas.sql", "tables.sql"):
        db.execute((here / name).read_text(encoding="utf-8"))
    db.execute("SET ROLE dashboard_ro")
    for table in ("reporting.kpi_quarter", "followup.enrollment_card"):
        try:
            print(f"{table}：{db.execute(f'SELECT * FROM {table}').fetchall()}")
        except psycopg.errors.InsufficientPrivilege:
            print(f"{table}：沒有權限")
