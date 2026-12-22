"""接收端：管考。同一則事件送來幾次，都只算一次。"""
import json

from confluent_kafka import Consumer

from outbox import KAFKA


def handle(db, event: dict) -> bool:
    with db.transaction():
        new = db.execute(
            "INSERT INTO processed_messages VALUES ('reporting', %s) ON CONFLICT DO NOTHING",
            (event["event_id"],),
        ).rowcount == 1
        if new:
            db.execute("UPDATE kpi SET valid_cases = valid_cases + 1")
    return new


def consume(db, topic: str) -> list[str]:
    """讀到沒有新訊息為止。處理完才提交 offset。"""
    consumer = Consumer({"bootstrap.servers": KAFKA, "group.id": "reporting",
                         "enable.auto.commit": False, "auto.offset.reset": "earliest"})
    consumer.subscribe([topic])
    got, idle = [], 0
    while idle < (3 if got else 20):
        message = consumer.poll(1.0)
        if message is None or message.error():
            idle += 1
            continue
        idle = 0
        event = json.loads(message.value())
        handle(db, event)
        consumer.commit(message, asynchronous=False)
        got.append(event["event_id"])
    consumer.close()
    return got


def valid_cases(db) -> int:
    return db.execute("SELECT valid_cases FROM kpi").fetchone()[0]
