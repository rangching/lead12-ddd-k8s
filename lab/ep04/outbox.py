"""發送端：收案卡和事件寫進同一個交易，再由 relay 送到 Kafka。"""
import json
from uuid import uuid4

from confluent_kafka import Producer

KAFKA = "127.0.0.1:59092"


def confirm(db, case_id: str, person_token: str) -> None:
    """卡片和要公告的事件，一起成功或一起失敗。"""
    event = {"event_id": str(uuid4()), "type": "EnrollmentConfirmed", "case_id": case_id}
    with db.transaction():
        db.execute("INSERT INTO enrollments VALUES (%s, %s, '示範計畫', 2027)", (case_id, person_token))
        db.execute("INSERT INTO outbox (event_id, key, body) VALUES (%s, %s, %s)",
                   (event["event_id"], case_id, json.dumps(event)))


def relay(db, topic: str, crash: bool = False) -> None:
    """把還沒送的事件送出去。crash=True：送出了，還沒記下來就當機。"""
    producer = Producer({"bootstrap.servers": KAFKA, "message.timeout.ms": 15000})
    waiting = db.execute("SELECT position, key, body FROM outbox WHERE sent_at IS NULL ORDER BY position").fetchall()
    for position, key, body in waiting:
        failed = []
        producer.produce(topic, key=key, value=body, on_delivery=lambda error, _: error and failed.append(error))
        if producer.flush(20) or failed:  # 沒收到「已送達」就不能記成送出，下次再送
            raise RuntimeError(f"Kafka 沒有收下：{failed or '逾時'}")
        if crash:
            return
        db.execute("UPDATE outbox SET sent_at = now() WHERE position = %s", (position,))
