import socket
from uuid import uuid4

import psycopg
import pytest
from outbox import confirm, relay
from reporting import consume, valid_cases


@pytest.fixture
def fresh(db, here):
    db.execute((here / "schema.sql").read_text(encoding="utf-8"))
    return db


@pytest.fixture
def topic():
    try:
        socket.create_connection(("127.0.0.1", 59092), 3).close()
    except OSError:
        pytest.skip("連不到 Kafka，先執行 docker compose up -d --wait")
    return f"test.{uuid4().hex[:8]}"


def count(db, table):
    return db.execute(f"SELECT count(*) FROM {table}").fetchone()[0]


def test_card_and_event_are_saved_together(fresh):
    confirm(fresh, "C-017", "P-08")
    assert (count(fresh, "enrollments"), count(fresh, "outbox")) == (1, 1)


def test_same_event_twice_counts_once(fresh, topic):
    confirm(fresh, "C-017", "P-08")
    relay(fresh, topic, crash=True)
    relay(fresh, topic)
    got = consume(fresh, topic)
    assert len(got) == 2 and len(set(got)) == 1
    assert valid_cases(fresh) == 1


def test_rejected_event_stays_in_outbox(fresh, topic):
    confirm(fresh, "C-017", "P-08")
    with pytest.raises(RuntimeError):
        relay(fresh, "不合法的 topic 名稱")
    assert fresh.execute("SELECT count(*) FROM outbox WHERE sent_at IS NULL").fetchone()[0] == 1


def test_same_person_twice_is_refused(fresh):
    confirm(fresh, "C-017", "P-08")
    with pytest.raises(psycopg.errors.UniqueViolation):
        confirm(fresh, "C-021", "P-08")
    assert (count(fresh, "enrollments"), count(fresh, "outbox")) == (1, 1)
