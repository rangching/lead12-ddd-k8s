"""重建事件表，再問：截至 3 月 31 日，有效收案是幾人？"""
from pathlib import Path

import psycopg

here = Path(__file__).parent
with psycopg.connect("postgresql://lab:lab-only@127.0.0.1:55432/lab", autocommit=True) as db:
    db.execute((here / "events.sql").read_text(encoding="utf-8"))
    cards, people = db.execute((here / "as_of.sql").read_text(encoding="utf-8")).fetchone()
    print(f"截至 3 月 31 日：{cards} 張收案卡，{people} 人")
    now = db.execute("SELECT count(DISTINCT person_token) FROM enrollment_events WHERE type = 'EnrollmentConfirmed'")
    print(f"不看截止日：{now.fetchone()[0]} 人")
