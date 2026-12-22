"""把一則「收案已確認」送兩次，看管考會不會多算。"""
from pathlib import Path
from uuid import uuid4

import psycopg

from outbox import confirm, relay
from reporting import consume, valid_cases

topic = f"enrollment.events.{uuid4().hex[:8]}"  # 每次用新的 topic，不受上次影響
with psycopg.connect("postgresql://lab:lab-only@127.0.0.1:55432/lab", autocommit=True) as db:
    db.execute(Path(__file__).with_name("schema.sql").read_text(encoding="utf-8"))
    confirm(db, "C-017", "P-08")
    print("收案卡 1 張，寄件匣 1 則")
    relay(db, topic, crash=True)
    relay(db, topic)
    print("relay 送出後當機，重開後再送一次")
    got = consume(db, topic)
    print(f"Kafka 送來 {len(got)} 則，不同的事件編號有 {len(set(got))} 個")
    print(f"管考的有效收案：{valid_cases(db)} 人")
